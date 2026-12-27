'use client';
import { useEffect, useRef, useState } from 'react';
import { inArtifact } from '@/platform/claude';
import { download } from '@/platform/download';
import { useApp } from '@/state/store';
import { Tabs } from './bits';

export default function Serial() {
  const [src, setSrc] = useState<'sim' | 'real'>('sim');
  return <div className="col"><div className="bar"><Tabs label="Serial source" items={[['sim', 'Simulated board'], ['real', 'Real board over USB']]} value={src} on={setSrc} /></div>{src === 'sim' ? <Sim /> : <Real />}</div>;
}
const Out = ({ text, empty }: { text: string; empty: string }) => {
  const r = useRef<HTMLPreElement>(null), stick = useRef(true);
  useEffect(() => { if (r.current && stick.current) r.current.scrollTop = r.current.scrollHeight; }, [text]);
  return <pre ref={r} className="ser" tabIndex={0} aria-label="Serial output" onScroll={(e) => { const t = e.currentTarget; stick.current = t.scrollHeight - t.scrollTop - t.clientHeight < 30; }}>{text.slice(-12000) || <span className="dim">{empty}</span>}</pre>;
};
const Send = ({ on, dis }: { on(t: string): void; dis: boolean }) => { const [t, set] = useState(''); return <form className="ask" onSubmit={(e) => { e.preventDefault(); on(t); set(''); }}><input id="serial-in" value={t} onChange={(e) => set(e.target.value)} placeholder="Send text to the board" aria-label="Send text to the board" autoComplete="off" /><button disabled={dis || !t}>Send</button></form>; };
function Sim() {
  const { serial, status, events, error, project } = useApp();
  const S = useApp.getState();
  return <>
    <div className="bar">
      <span className="dim" style={{ fontSize: 12 }}>Baud: 115200 (simulated)</span>
      <span className="sp" />
      <button className="wb-mini" disabled={!serial} onClick={() => S.set({ serial: '' })}>Clear</button>
      <button className="wb-mini" disabled={!serial} onClick={() => void download(`${project.name.replace(/\s+/g, '_') || 'serial'}.log`, serial)}>Download .log</button>
    </div>
    {error && <p className="note bad">{error.msg}</p>}
    {events.map((e) => <p key={e} className="note warn">{e}</p>)}
    <Out text={serial} empty="Press Run. Serial output appears here." />
    <Send dis={status !== 'running'} on={(t) => useApp.getState().send(t)} />
  </>;
}
/** Web Serial monitor. Read and write only: it never flashes firmware. */
function Real() {
  const [text, setText] = useState(''), [port, setPort] = useState<any>(null), [baud, setBaud] = useState(115200), [err, setErr] = useState('');
  const live = useRef<{ stop: boolean; reader?: any }>({ stop: true });
  const nav = typeof navigator === 'undefined' ? null : (navigator as any).serial;
  const close = async (p: any) => { live.current.stop = true; try { await live.current.reader?.cancel(); } catch { /* port already gone */ } try { await p?.close(); } catch { /* port already gone */ } setPort(null); };
  const open = async () => {
    setErr('');
    let p: any;
    try { p = await nav.requestPort(); await p.open({ baudRate: baud }); } catch (e: any) { setErr(e?.name === 'NotFoundError' ? 'No port was chosen.' : 'The port could not be opened. Close the Arduino IDE serial monitor and try again.'); return; }
    setPort(p); live.current = { stop: false };
    const dec = new TextDecoder();
    while (p.readable && !live.current.stop) {
      const rd = p.readable.getReader(); live.current.reader = rd;
      try { for (;;) { const { value, done } = await rd.read(); if (done) break; setText((t) => (t + dec.decode(value, { stream: true })).slice(-20000)); } } catch { setErr('The board was disconnected.'); live.current.stop = true; } finally { rd.releaseLock(); }
    }
    setPort(null);
  };
  if (inArtifact() || !nav) return <div className="pad"><p>{inArtifact() ? 'This hosted page cannot reach USB devices. Run the downloaded project on your computer and open it in Chrome or Edge to use a real board here.' : 'This browser has no Web Serial support. Use Chrome or Edge on a computer.'}</p><p className="dim">To put firmware on your board: save the .ino file, open it in Arduino IDE, choose “DOIT ESP32 DEVKIT V1” and upload.</p></div>;
  return <><div className="bar"><label>Speed <select id="baud" value={baud} disabled={!!port} onChange={(e) => setBaud(+e.target.value)}>{[9600, 57600, 115200, 256000, 921600].map((b) => <option key={b}>{b}</option>)}</select></label>{port ? <button onClick={() => void close(port)}>Disconnect</button> : <button className="pri" onClick={() => void open()}>Connect a board</button>}<span className="dim">{port ? 'Connected to real hardware' : 'Your browser asks which port to use.'}</span></div>
    {err && <p className="note warn">{err}</p>}<Out text={text} empty="Output from the real board appears here." />
    <Send dis={!port} on={async (t) => { try { const w = port.writable.getWriter(); await w.write(new TextEncoder().encode(t + '\n')); w.releaseLock(); } catch { setErr('The text was not sent.'); } }} /></>;
}
