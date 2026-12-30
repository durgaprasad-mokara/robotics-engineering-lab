'use client';
import { useMemo, useState } from 'react';
import {
  analyzeBytes,
  decode16BitAll,
  decodeExtendedSlice,
  decodeFloat32All,
  decodeInt32All,
  decodeStrictUtf8,
  decodeUint32All,
  parseHexInput,
  type ExtendedDataType,
} from '@/engine/hexAnalyzer/analyzer';
import { verifyRtuCrc } from '@/engine/modbus/crc';
import { explainRtuFrame, parseRtuResponse } from '@/engine/modbus/protocol';
import type { ByteWordOrder } from '@/engine/modbus/types';
import { download } from '@/platform/download';
import { useApp } from '@/state/store';
import { copy } from './bits';

type HexTab = 'analyzer' | 'inspector' | 'endian' | 'modbus' | 'history' | 'docs';

const SAMPLES: Array<{ label: string; hex: string }> = [
  { label: 'Mixed ASCII + Float (1.0)', hex: '41 42 43 44 3F 80 00 00' },
  { label: 'Temp Sensor FLOAT32 (10.0)', hex: '41 20 00 00' },
  { label: 'Energy Meter UINT32 (1234)', hex: '00 00 04 D2' },
  { label: 'Signed INT16 (-1)', hex: 'FF FF' },
  { label: 'Modbus RTU Req (01 03)', hex: '01 03 00 00 00 02 C4 0B' },
];

const ORDERS: Array<{ order: ByteWordOrder; title: string }> = [
  { order: 'ABCD', title: 'Big Endian (ABCD)' },
  { order: 'DCBA', title: 'Little Endian (DCBA)' },
  { order: 'BADC', title: 'Mid-Big Endian (BADC)' },
  { order: 'CDAB', title: 'Mid-Little Endian (CDAB)' },
];

export default function HexAnalyzerView() {
  const S = useApp.getState();
  const [tab, setTab] = useState<HexTab>('analyzer');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  const [rawInput, setRawInput] = useState('41 42 43 44 3F 80 00 00');
  const [analyzedInput, setAnalyzedInput] = useState('41 42 43 44 3F 80 00 00');
  const [partialByte, setPartialByte] = useState(false);
  const [textMode, setTextMode] = useState<'ascii' | 'utf-8'>('ascii');

  // Byte/Group Inspector state
  const [selStart, setSelStart] = useState(0);
  const [selEnd, setSelEnd] = useState(3);
  const [extType, setExtType] = useState<ExtendedDataType>('FLOAT32');
  const [extOrder, setExtOrder] = useState<ByteWordOrder>('ABCD');
  const [extScale, setExtScale] = useState(1);
  const [extOffset, setExtOffset] = useState(0);
  const [extUnit, setExtUnit] = useState('');

  // History
  const [history, setHistory] = useState<Array<{ id: string; at: number; hex: string; note: string }>>([]);

  const parsed = useMemo(() => parseHexInput(analyzedInput, partialByte), [analyzedInput, partialByte]);
  const byteDetails = useMemo(() => analyzeBytes(parsed.bytes), [parsed.bytes]);
  const utf8Result = useMemo(() => decodeStrictUtf8(parsed.bytes), [parsed.bytes]);

  const f32Sets = useMemo(() => ORDERS.map((o) => ({ ...o, items: decodeFloat32All(parsed.bytes, o.order) })), [parsed.bytes]);
  const u32Sets = useMemo(() => ORDERS.map((o) => ({ ...o, items: decodeUint32All(parsed.bytes, o.order) })), [parsed.bytes]);
  const i32Sets = useMemo(() => ORDERS.map((o) => ({ ...o, items: decodeInt32All(parsed.bytes, o.order) })), [parsed.bytes]);

  const int16AB = useMemo(() => decode16BitAll(parsed.bytes, 'AB', true), [parsed.bytes]);
  const int16BA = useMemo(() => decode16BitAll(parsed.bytes, 'BA', true), [parsed.bytes]);
  const uint16AB = useMemo(() => decode16BitAll(parsed.bytes, 'AB', false), [parsed.bytes]);
  const uint16BA = useMemo(() => decode16BitAll(parsed.bytes, 'BA', false), [parsed.bytes]);

  const selectedSlice = useMemo(() => {
    const lo = Math.max(0, Math.min(selStart, parsed.bytes.length - 1));
    const hi = Math.max(lo, Math.min(selEnd, parsed.bytes.length - 1));
    return parsed.bytes.length > 0 ? parsed.bytes.subarray(lo, hi + 1) : new Uint8Array(0);
  }, [parsed.bytes, selStart, selEnd]);

  const extDecoded = useMemo(
    () => decodeExtendedSlice(selectedSlice, extType, extOrder, extScale, extOffset),
    [selectedSlice, extType, extOrder, extScale, extOffset],
  );

  // Modbus frame check
  const mbBytes = useMemo(() => Array.from(parsed.bytes), [parsed.bytes]);
  const mbCrc = useMemo(() => verifyRtuCrc(mbBytes), [mbBytes]);
  const mbParsed = useMemo(() => parseRtuResponse(mbBytes), [mbBytes]);
  const mbExplain = useMemo(() => explainRtuFrame(mbBytes, 'rx'), [mbBytes]);

  const runAnalyze = () => {
    setAnalyzedInput(rawInput);
    const p = parseHexInput(rawInput, partialByte);
    if (p.valid && p.normalizedHex) {
      setHistory((prev) => [{ id: `hx-${Date.now().toString(36)}`, at: Date.now(), hex: rawInput.trim(), note: `${p.totalBytes} bytes` }, ...prev.slice(0, 29)]);
    }
  };

  const pasteClipboard = async () => {
    try {
      const txt = await navigator.clipboard.readText();
      setRawInput(txt);
      setAnalyzedInput(txt);
    } catch {
      S.say('Clipboard paste blocked by browser; paste with Ctrl+V.');
    }
  };

  return (
    <div className="mb-shell" data-mb-theme={theme}>
      <header className="mb-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="mb-logo" style={{ background: '#7c3aed' }}>0x</span>
          <div>
            <strong>Hex Converter</strong>
            <small className="dim">
              Convert raw hexadecimal data into readable engineering values. Analyze byte order, word order, signed/unsigned integers, floats, ASCII &amp; binary.
            </small>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}>
            {theme === 'dark' ? '☀ Light' : '🌙 Dark'}
          </button>
          <button type="button" onClick={() => download('hex_analysis.json', JSON.stringify({ input: analyzedInput, normalized: parsed.normalizedHex, bytes: byteDetails, float32: f32Sets, uint32: u32Sets, int32: i32Sets }, null, 2))}>
            Export JSON
          </button>
        </div>
      </header>

      <nav className="mb-nav" aria-label="Industrial Hex Analyzer Navigation">
        {(
          [
            ['analyzer', 'Hex Analyzer'],
            ['inspector', 'Byte & Bit Inspector'],
            ['endian', 'Endian & Data Type Decoder'],
            ['modbus', 'Modbus Data Decoder'],
            ['history', `Conversion History (${history.length})`],
            ['docs', 'Documentation'],
          ] as Array<[HexTab, string]>
        ).map(([id, lbl]) => (
          <button key={id} type="button" className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{lbl}</button>
        ))}
      </nav>

      <div className="mb-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* HEX STRING INPUT PANEL */}
        <section className="mb-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            <strong>HEX STRING INPUT</strong>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                aria-label="Sample Data"
                value=""
                onChange={(e) => {
                  if (!e.target.value) return;
                  setRawInput(e.target.value);
                  setAnalyzedInput(e.target.value);
                }}
              >
                <option value="">Load Sample Data…</option>
                {SAMPLES.map((s) => <option key={s.label} value={s.hex}>{s.label}</option>)}
              </select>
              <label className="ck" style={{ padding: '2px 8px', border: '1px solid var(--ln)', borderRadius: 5 }}>
                <input type="checkbox" checked={partialByte} onChange={(e) => setPartialByte(e.target.checked)} />
                <span style={{ fontSize: 12.5 }}>Partial-Byte Mode</span>
              </label>
            </div>
          </div>

          <textarea
            rows={3}
            value={rawInput}
            onChange={(e) => { setRawInput(e.target.value); setAnalyzedInput(e.target.value); }}
            placeholder="Enter raw hex bytes, e.g. 41 42 43 44 3F 80 00 00"
            style={{ width: '100%', fontFamily: 'var(--m)', fontSize: 14 }}
          />

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8, alignItems: 'center' }}>
            <button type="button" className="pri" onClick={runAnalyze}>Analyze Data</button>
            <button type="button" onClick={() => void pasteClipboard()}>Paste</button>
            <button type="button" onClick={() => copy(parsed.normalizedHex)}>Copy Normalized</button>
            <button type="button" onClick={() => { setRawInput(''); setAnalyzedInput(''); }}>Clear</button>
            <span className={`mb-badge ${parsed.valid ? 'ok' : 'bad'}`}>{parsed.valid ? 'VALID HEX' : 'INVALID HEX'}</span>
          </div>

          {!parsed.valid && parsed.error && (
            <div className="note bad" style={{ marginTop: 8, borderRadius: 5 }}>{parsed.error}</div>
          )}

          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12.5, marginTop: 10 }} className="dim">
            <span>Normalized: <code style={{ color: 'var(--ink)' }}>{parsed.normalizedHex || '—'}</code></span>
            <span>Bytes: <strong>{parsed.totalBytes}</strong></span>
            <span>Bits: <strong>{parsed.totalBits}</strong></span>
            <span>Input Length: <strong>{parsed.inputLength}</strong></span>
            <span>16-bit groups: <strong>{parsed.complete16Count}</strong></span>
            <span>32-bit groups: <strong>{parsed.complete32Count}</strong></span>
            <span>64-bit groups: <strong>{parsed.complete64Count}</strong></span>
          </div>
        </section>

        {tab === 'analyzer' && (
          <>
            {/* ASCII & BINARY ANALYZERS */}
            <div className="mb-grid-2">
              <section className="mb-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <h2 style={{ margin: 0 }}>ASCII / UTF-8 Analyzer</h2>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className={textMode === 'ascii' ? 'pri' : ''} onClick={() => setTextMode('ascii')}>ASCII</button>
                    <button type="button" className={textMode === 'utf-8' ? 'pri' : ''} onClick={() => setTextMode('utf-8')}>UTF-8</button>
                    <button type="button" onClick={() => copy(textMode === 'utf-8' ? utf8Result.text : byteDetails.map((b) => b.ascii).join(''))}>Copy</button>
                  </div>
                </div>
                {textMode === 'utf-8' ? (
                  utf8Result.valid ? (
                    <pre className="ser" style={{ borderRadius: 6 }}>{utf8Result.text || '(empty)'}</pre>
                  ) : (
                    <div className="note bad" style={{ borderRadius: 6 }}>{utf8Result.error}</div>
                  )
                ) : (
                  <div className="scroll" style={{ maxHeight: 220, overflowY: 'auto' }}>
                    <table className="tb">
                      <thead><tr><th>Byte</th><th>Hex</th><th>ASCII</th></tr></thead>
                      <tbody>
                        {byteDetails.map((b) => (
                          <tr key={b.index}>
                            <td>{b.index}</td>
                            <td><code>{b.hex}</code></td>
                            <td><code style={{ color: b.isPrintable ? 'var(--ok)' : 'var(--yel)' }}>{b.ascii}</code></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="mb-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <h2 style={{ margin: 0 }}>Binary Analyzer (Bit 7 → 0)</h2>
                  <button type="button" onClick={() => copy(byteDetails.map((b) => b.binary).join(' '))}>Copy Binary</button>
                </div>
                <div className="scroll" style={{ maxHeight: 220, overflowY: 'auto' }}>
                  <table className="tb">
                    <thead><tr><th>#</th><th>Hex</th><th>Binary</th><th>Dec</th><th>ASCII</th></tr></thead>
                    <tbody>
                      {byteDetails.map((b) => (
                        <tr key={b.index}>
                          <td>{b.index}</td>
                          <td><code>{b.hex}</code></td>
                          <td><code>{b.binary}</code></td>
                          <td>{b.decimal}</td>
                          <td><code>{b.ascii}</code></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            {/* 4 FLOAT32 PANELS IN ONE ROW */}
            <section>
              <h2 style={{ margin: '4px 0 8px' }}>Floating-Point Analyzer (IEEE-754 FLOAT32)</h2>
              <div className="hx-row-4">
                {f32Sets.map((s) => (
                  <div key={s.order} className="mb-card">
                    <strong style={{ color: 'var(--bl)' }}>Float – {s.title}</strong>
                    {s.items.length === 0 ? (
                      <p className="dim" style={{ fontSize: 12.5, marginTop: 6 }}>Need ≥ 4 bytes.</p>
                    ) : (
                      s.items.map((it) => (
                        <div key={it.chunkIndex} className="mb-subcard" style={{ marginTop: 8, fontSize: 12.5 }}>
                          <div style={{ fontSize: 18, fontWeight: 700, color: it.valid ? 'var(--ok)' : 'var(--red)' }}>
                            {it.valid ? it.value : String(it.value)}
                          </div>
                          <div className="dim">Raw: <code>{it.rawHex}</code></div>
                          <div className="dim">Reordered: <code>{it.reorderedHex}</code></div>
                          <div className="dim">Bin: <code style={{ fontSize: 11 }}>{it.binary32}</code></div>
                          <div className="dim">Sign: {it.signBit} · Exp: {it.exponentUnbiased} · Mant: <code>{it.mantissaHex}</code></div>
                        </div>
                      ))
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* 4 UINT32 PANELS IN ONE ROW */}
            <section>
              <h2 style={{ margin: '4px 0 8px' }}>UINT32 Analyzer (Unsigned 32-Bit)</h2>
              <div className="hx-row-4">
                {u32Sets.map((s) => (
                  <div key={s.order} className="mb-card">
                    <strong style={{ color: 'var(--bl)' }}>UINT32 – {s.title}</strong>
                    {s.items.length === 0 ? (
                      <p className="dim" style={{ fontSize: 12.5, marginTop: 6 }}>Need ≥ 4 bytes.</p>
                    ) : (
                      s.items.map((it) => (
                        <div key={it.chunkIndex} className="mb-subcard" style={{ marginTop: 8, fontSize: 12.5 }}>
                          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink)' }}>{it.decimalValue}</div>
                          <div className="dim">Hex: <code>{it.hexValue}</code></div>
                          <div className="dim">Raw: <code>{it.rawHex}</code> → <code>{it.reorderedHex}</code></div>
                          <div className="dim">Bin: <code style={{ fontSize: 11 }}>{it.binary32}</code></div>
                        </div>
                      ))
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* 4 INT32 PANELS IN ONE ROW */}
            <section>
              <h2 style={{ margin: '4px 0 8px' }}>INT32 Analyzer (Signed Two&apos;s-Complement)</h2>
              <div className="hx-row-4">
                {i32Sets.map((s) => (
                  <div key={s.order} className="mb-card">
                    <strong style={{ color: 'var(--bl)' }}>INT32 – {s.title}</strong>
                    {s.items.length === 0 ? (
                      <p className="dim" style={{ fontSize: 12.5, marginTop: 6 }}>Need ≥ 4 bytes.</p>
                    ) : (
                      s.items.map((it) => (
                        <div key={it.chunkIndex} className="mb-subcard" style={{ marginTop: 8, fontSize: 12.5 }}>
                          <div style={{ fontSize: 18, fontWeight: 700, color: it.isNegative ? 'var(--or)' : 'var(--ok)' }}>{it.signedValue}</div>
                          <div className="dim">Unsigned eq: {it.unsignedEquivalent} · {it.isNegative ? 'Negative' : 'Positive/Zero'}</div>
                          <div className="dim">Raw: <code>{it.rawHex}</code> → <code>{it.reorderedHex}</code></div>
                          <div className="dim">Bin: <code style={{ fontSize: 11 }}>{it.binary32}</code></div>
                        </div>
                      ))
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* 4 INT16 / UINT16 PANELS IN ONE ROW */}
            <section>
              <h2 style={{ margin: '4px 0 8px' }}>16-Bit Analyzer (INT16 &amp; UINT16)</h2>
              <div className="hx-row-4">
                {[
                  { title: 'INT16 – Big Endian (AB)', items: int16AB },
                  { title: 'INT16 – Little Endian (BA)', items: int16BA },
                  { title: 'UINT16 – Big Endian (AB)', items: uint16AB },
                  { title: 'UINT16 – Little Endian (BA)', items: uint16BA },
                ].map((grp) => (
                  <div key={grp.title} className="mb-card">
                    <strong style={{ color: 'var(--bl)' }}>{grp.title}</strong>
                    {grp.items.length === 0 ? (
                      <p className="dim" style={{ fontSize: 12.5, marginTop: 6 }}>Need ≥ 2 bytes.</p>
                    ) : (
                      grp.items.map((it) => (
                        <div key={it.registerIndex} className="mb-subcard" style={{ marginTop: 8, fontSize: 12.5 }}>
                          <div style={{ fontSize: 17, fontWeight: 700 }}>{it.value}</div>
                          <div className="dim">Reg #{it.registerIndex} · Raw: <code>{it.rawHex}</code> → <code>{it.reorderedHex}</code></div>
                          <div className="dim">Bin: <code>{it.binary16}</code></div>
                        </div>
                      ))
                    )}
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {(tab === 'inspector' || tab === 'endian') && (
          <section className="mb-card">
            <h2 style={{ margin: '0 0 8px' }}>Interactive Byte-Level &amp; Engineering Data Type Inspector</h2>
            <p className="dim">Click bytes to select a slice, inspect individual bits (7→0), and decode with scaling.</p>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              {byteDetails.map((b, idx) => {
                const selected = idx >= Math.min(selStart, selEnd) && idx <= Math.max(selStart, selEnd);
                return (
                  <button
                    key={b.index}
                    type="button"
                    className={selected ? 'pri' : ''}
                    onClick={(e) => {
                      if (e.shiftKey) setSelEnd(idx);
                      else { setSelStart(idx); setSelEnd(Math.min(parsed.bytes.length - 1, idx + 3)); }
                    }}
                    style={{ fontFamily: 'var(--m)', padding: '6px 10px' }}
                  >
                    <div>{b.hex}</div>
                    <small style={{ fontSize: 10, opacity: 0.8 }}>[{idx}] {b.ascii}</small>
                  </button>
                );
              })}
            </div>

            {byteDetails[selStart] && (
              <div className="mb-subcard" style={{ marginBottom: 12 }}>
                <strong>Byte [{selStart}] Bit Breakdown (MSB 7 → LSB 0):</strong>
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  {byteDetails[selStart]!.bits.map((bit, bi) => (
                    <span key={bi} className={`mb-badge ${bit ? 'ok' : ''}`} style={{ fontFamily: 'var(--m)', padding: '4px 10px' }}>
                      b{7 - bi}: {bit}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
              <label>
                <small className="dim">Data Type</small>
                <select value={extType} onChange={(e) => setExtType(e.target.value as ExtendedDataType)} style={{ width: '100%' }}>
                  {(['UINT8', 'INT8', 'UINT16', 'INT16', 'UINT32', 'INT32', 'UINT64', 'INT64', 'FLOAT32', 'FLOAT64', 'ASCII', 'UTF-8', 'BOOL', 'BITFIELD'] as ExtendedDataType[]).map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                <small className="dim">Byte / Word Order</small>
                <select value={extOrder} onChange={(e) => setExtOrder(e.target.value as ByteWordOrder)} style={{ width: '100%' }}>
                  <option value="ABCD">ABCD (Big Endian)</option>
                  <option value="DCBA">DCBA (Little Endian)</option>
                  <option value="BADC">BADC (Mid-Big)</option>
                  <option value="CDAB">CDAB (Mid-Little)</option>
                </select>
              </label>
              <label><small className="dim">Scale</small><input type="number" step="any" value={extScale} onChange={(e) => setExtScale(Number(e.target.value) || 1)} style={{ width: '100%' }} /></label>
              <label><small className="dim">Offset</small><input type="number" step="any" value={extOffset} onChange={(e) => setExtOffset(Number(e.target.value) || 0)} style={{ width: '100%' }} /></label>
              <label><small className="dim">Unit</small><input value={extUnit} onChange={(e) => setExtUnit(e.target.value)} placeholder="V, °C, kW…" style={{ width: '100%' }} /></label>
            </div>

            <div className="mb-subcard" style={{ marginTop: 12 }}>
              {extDecoded.ok ? (
                <dl className="res" style={{ margin: 0 }}>
                  <div><dt>Selected Bytes</dt><dd><code>{extDecoded.hex}</code></dd></div>
                  <div><dt>Binary</dt><dd><code>{extDecoded.binary}</code></dd></div>
                  <div className="hi"><dt>Engineering Value</dt><dd>{String(extDecoded.engineering)} {extUnit}</dd></div>
                </dl>
              ) : (
                <div className="note bad">{extDecoded.error}</div>
              )}
            </div>
          </section>
        )}

        {tab === 'modbus' && (
          <section className="mb-card">
            <h2 style={{ margin: '0 0 6px' }}>Industrial Modbus Data Decoder</h2>
            <p className="dim">Validates raw hex as a Modbus RTU frame (does not assume arbitrary hex is valid Modbus).</p>
            <div className={`note ${mbCrc.valid ? '' : 'bad'}`} style={{ borderRadius: 6, marginBottom: 10 }}>
              <strong>CRC-16/MODBUS:</strong> Received <code>0x{mbCrc.receivedWord.toString(16).toUpperCase().padStart(4, '0')}</code> · Calculated <code>0x{mbCrc.calculatedWord.toString(16).toUpperCase().padStart(4, '0')}</code> · <strong>{mbCrc.valid ? 'VALID RTU FRAME' : 'NOT A VALID RTU FRAME'}</strong>
            </div>
            {mbParsed.valid && mbParsed.registers.length > 0 && (
              <div className="note" style={{ borderRadius: 6, marginBottom: 10 }}>
                Extracted 16-bit Registers: <code>{mbParsed.registers.map((r) => `${r} (0x${r.toString(16).toUpperCase().padStart(4, '0')})`).join(', ')}</code>
              </div>
            )}
            <table className="tb">
              <thead><tr><th>Field</th><th>Hex</th><th>Meaning</th></tr></thead>
              <tbody>
                {mbExplain.map((f, i) => (
                  <tr key={i}><td>{f.label}</td><td><code>{f.hex}</code></td><td>{f.meaning}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {tab === 'history' && (
          <section className="mb-card">
            <h2 style={{ margin: '0 0 8px' }}>Hex Analysis History</h2>
            {history.length === 0 ? (
              <p className="dim">Click &ldquo;Analyze Data&rdquo; to record a hex analysis snapshot.</p>
            ) : (
              <ul className="sv">
                {history.map((h) => (
                  <li key={h.id}>
                    <span><code>{h.hex}</code> <small className="dim">{new Date(h.at).toLocaleString()} · {h.note}</small></span>
                    <button type="button" onClick={() => { setRawInput(h.hex); setAnalyzedInput(h.hex); setTab('analyzer'); }}>Load</button>
                    <button type="button" className="dng" onClick={() => setHistory((p) => p.filter((x) => x.id !== h.id))}>Delete</button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {tab === 'docs' && (
          <section className="mb-card">
            <h2>Endianness Reference (Example: 12 34 56 78)</h2>
            <table className="tb">
              <thead><tr><th>Format</th><th>Name</th><th>Byte Sequence</th><th>Description</th></tr></thead>
              <tbody>
                <tr><td><code>ABCD</code></td><td>Big Endian</td><td><code>12 34 56 78</code></td><td>Most significant byte first (standard network/Modbus 16-bit order)</td></tr>
                <tr><td><code>BADC</code></td><td>Mid-Big Endian</td><td><code>34 12 78 56</code></td><td>Byte swap within each 16-bit word</td></tr>
                <tr><td><code>CDAB</code></td><td>Mid-Little Endian</td><td><code>56 78 12 34</code></td><td>Word swap within a 32-bit value (common in Modicon/PLCs)</td></tr>
                <tr><td><code>DCBA</code></td><td>Little Endian</td><td><code>78 56 34 12</code></td><td>Least significant byte first (x86/ARM memory layout)</td></tr>
              </tbody>
            </table>
          </section>
        )}
      </div>
    </div>
  );
}
