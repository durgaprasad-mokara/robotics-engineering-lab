'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type AgentAction, type AgentHost, executeAgentTool } from '@/engine/agent';
import { aiContext } from '@/engine/export';
import { tr } from '@/engine/i18n';
import { type Lang, LANGS } from '@/engine/lessons';
import { PART } from '@/engine/parts';
import { AGENT_SYSTEM, AiError, aiReady, ask, askAgent, SYSTEM } from '@/platform/ai';
import { inArtifact } from '@/platform/claude';
import { canListen, listen, Speaker, type Speech } from '@/platform/voice';
import { createAgentHost, useApp } from '@/state/store';
import { Md, Tabs } from './bits';

const LN = { en: 'English', te: 'Telugu (తెలుగు)', hi: 'Hindi (हिन्दी)' };
const Q = {
  en: ['Explain how a buck converter changes voltage from 12V to 5V.', 'Build a blinking LED circuit on GPIO23 and run it', 'Check my wiring and fix any issues', 'Improve this code'],
  te: ['buck converter 12V నుండి 5V కు voltage ను ఎలా మారుస్తుందో వివరించండి.', 'GPIO23 పై బ్లింకింగ్ LED సర్క్యూట్ నిర్మించి రన్ చేయి', 'నా వైరింగ్ చెక్ చేసి సమస్యలను సరిచేయి', 'ఈ కోడ్‌ను మెరుగుపరచు'],
  hi: ['समझाएं कि buck converter 12V से 5V में voltage कैसे बदलता है।', 'GPIO23 पर ब्लिंकिंग LED सर्किट बनाकर चलाओ', 'मेरी वायरिंग जांचो और समस्याएं ठीक करो', 'इस कोड को बेहतर बनाओ'],
};

function runLocalAgentFallback(query: string, lang: Lang, host: AgentHost): { text: string; actions: AgentAction[] } {
  const q = query.toLowerCase();
  const actions: AgentAction[] = [];
  const runTool = (name: string, input: Record<string, unknown>) => {
    const r = executeAgentTool(name, input, host);
    actions.push({ name, ok: r.ok, summary: r.summary });
    return r;
  };

  if (q.includes('buck') || q.includes('lm2596') || q.includes('12v') || q.includes('5v')) {
    const text = {
      en: 'A buck converter (such as the LM2596) steps down 12V DC to 5V DC using a fast switching transistor, an inductor, a catch diode, and an output capacitor. By turning the switch ON and OFF rapidly at a duty cycle of roughly 5/12 (~42%), the inductor stores energy during ON time and releases it smoothly during OFF time, giving a regulated 5V output with much higher efficiency and less heat than a linear regulator.',
      te: 'LM2596 వంటి buck converter 12V DC voltage ను 5V DC కు తగ్గించడానికి వేగవంతమైన switching transistor, inductor, diode మరియు output capacitor ను ఉపయోగిస్తుంది. స్విచ్ సుమారు 42% duty cycle (5/12) తో వేగంగా ON మరియు OFF అవడం వల్ల, ON సమయంలో inductor లో శక్తి నిల్వ అయి OFF సమయంలో సున్నితంగా లోడ్‌కు అందుతుంది. దీని వల్ల linear regulator కంటే తక్కువ వేడి మరియు ఎక్కువ సామర్థ్యంతో స్థిరమైన 5V అవుట్‌పుట్ లభిస్తుంది.',
      hi: 'LM2596 जैसा buck converter 12V DC voltage को 5V DC में बदलने के लिए तेज switching transistor, inductor, diode और output capacitor का उपयोग करता है। लगभग 42% duty cycle (5/12) पर स्विच के तेजी से ON और OFF होने से ON समय में inductor ऊर्जा संग्रहीत करता है और OFF समय में इसे लोड को देता है। इससे linear regulator की तुलना में कम गर्मी और अधिक दक्षता के साथ स्थिर 5V आउटपुट मिलता है।',
    }[lang];
    return { text, actions };
  }

  if (q.includes('18650') || q.includes('battery') || q.includes('బ్యాటరీ') || q.includes('बैटरी')) {
    const text = {
      en: 'A Li-ion 18650 cell has a nominal voltage of 3.7V (4.2V when fully charged and ~3.0V cutoff). Always use a BMS or protection board to prevent over-discharge, overcharge, or short circuits, and use a regulated 3.3V or 5V converter when powering an ESP32.',
      te: 'Li-ion 18650 సెల్ నామినల్ voltage 3.7V (పూర్తిగా ఛార్జ్ అయినప్పుడు 4.2V, కట్-ఆఫ్ ~3.0V). ఓవర్-ఛార్జ్, ఓవర్-డిశ్చార్జ్ మరియు షార్ట్ సర్క్యూట్ నుండి రక్షణ కోసం ఎల్లప్పుడూ BMS వాడాలి. ESP32 కు పవర్ ఇవ్వడానికి నియంత్రిత 3.3V లేదా 5V converter వాడండి.',
      hi: 'Li-ion 18650 सेल का नॉमिनल voltage 3.7V होता है (फुल चार्ज पर 4.2V और कट-ऑफ ~3.0V)। ओवर-चार्ज, ओवर-डिस्चार्ज और शॉर्ट सर्किट से सुरक्षा के लिए हमेशा BMS का उपयोग करें और ESP32 को पावर देने के लिए रेगुलेटेड 3.3V या 5V converter लगाएं।',
    }[lang];
    return { text, actions };
  }

  if (q.includes('blink') || q.includes('led') || q.includes('gpio23') || q.includes('బ్లింకింగ్') || q.includes('ब्लिंकिंग')) {
    runTool('load_template', { templateId: 'blink' });
    runTool('run_wiring_check', {});
    runTool('regenerate_firmware', {});
    runTool('control_simulation', { action: 'run' });
    const text = {
      en: 'Loaded the Blink LED circuit on ESP32 GPIO23 (`esp.D23` → `220 Ω` resistor → `LED` → `GND`), verified wiring, regenerated firmware, and started the simulation.',
      te: 'ESP32 GPIO23 పై Blink LED సర్క్యూట్ (`esp.D23` → `220 Ω` resistor → `LED` → `GND`) లోడ్ చేసి, వైరింగ్ చెక్ చేసి, ఫర్మ్‌వేర్ జనరేట్ చేసి, సిమ్యులేషన్ ప్రారంభించాను.',
      hi: 'ESP32 GPIO23 पर Blink LED सर्किट (`esp.D23` → `220 Ω` resistor → `LED` → `GND`) लोड किया, वायरिंग जांची, फर्मवेयर बनाया और सिमुलेशन शुरू किया।',
    }[lang];
    return { text, actions };
  }

  if (q.includes('esp32') || q.includes('gpio')) {
    const text = {
      en: 'The ESP32 DevKit V1 operates at 3.3V logic on all GPIO pins (5V on VIN). GPIOs 25, 26, 27, 32, and 33 are great general outputs, GPIO21 (SDA) and GPIO22 (SCL) are standard I2C pins, while GPIOs 34–39 are input-only.',
      te: 'ESP32 DevKit V1 లోని అన్ని GPIO పిన్లు 3.3V లాజిక్‌పై పనిచేస్తాయి (VIN పిన్ 5V తీసుకుంటుంది). GPIO 25, 26, 27, 32, 33 అవుట్‌పుట్‌కు ఉత్తమమైనవి, GPIO21 (SDA) మరియు GPIO22 (SCL) I2C పిన్లు, అలాగే GPIO 34–39 కేవలం ఇన్‌పుట్‌కు మాత్రమే.',
      hi: 'ESP32 DevKit V1 के सभी GPIO पिन 3.3V लॉजिक पर काम करते हैं (VIN पिन 5V लेता है)। GPIO 25, 26, 27, 32 और 33 आउटपुट के लिए सबसे उपयुक्त हैं, GPIO21 (SDA) व GPIO22 (SCL) I2C पिन हैं, और GPIO 34–39 केवल इनपुट के लिए हैं।',
    }[lang];
    return { text, actions };
  }

  if (q.includes('check') || q.includes('fix') || q.includes('వైరింగ్ చెక్') || q.includes('वायरिंग जांचो')) {
    const res = runTool('run_wiring_check', {});
    const data = res.data as { blocked: boolean; findings: Array<{ severity: string; title: string; fix: string }> };
    const list = data.findings.map((f) => `- **${f.severity.toUpperCase()}**: ${f.title} — ${f.fix}`).join('\n');
    const text = data.findings.length
      ? ({
          en: `Found ${data.findings.length} wiring finding(s):\n${list}`,
          te: `వైరింగ్‌లో ${data.findings.length} సమస్య(లు) కనిపించాయి:\n${list}`,
          hi: `वायरिंग में ${data.findings.length} समस्या(एँ) मिलीं:\n${list}`,
        }[lang])
      : ({
          en: 'Wiring check passed with 0 errors or dangers.',
          te: 'వైరింగ్ చెక్‌లో ఎలాంటి లోపాలు లేదా ప్రమాదాలు లేవు.',
          hi: 'वायरिंग जांच में कोई त्रुटि या खतरा नहीं मिला।',
        }[lang]);
    return { text, actions };
  }

  if (q.includes('code') || q.includes('కోడ్') || q.includes('कोड')) {
    runTool('regenerate_firmware', {});
    const text = {
      en: 'Regenerated clean Arduino C++ firmware from your current bench wiring and updated the Code editor.',
      te: 'ప్రస్తుత బెంచ్ వైరింగ్ ఆధారంగా Arduino C++ ఫర్మ్‌వేర్‌ను తిరిగి జనరేట్ చేసి కోడ్ ఎడిటర్‌లో అప్‌డేట్ చేశాను.',
      hi: 'वर्तमान बेंच वायरिंग के आधार पर Arduino C++ फर्मवेयर फिर से जनरेट करके कोड एडिटर में अपडेट कर दिया है।',
    }[lang];
    return { text, actions };
  }

  const st = runTool('get_bench_state', {});
  const info = st.data as { parts: Array<{ label: string; name: string }>; wires: Array<{ from: string; to: string }> };
  const summary = info.wires.map((w) => `- ${w.from} → ${w.to}`).join('\n') || (lang === 'te' ? 'వైర్లు లేవు.' : lang === 'hi' ? 'कोई वायर नहीं है।' : 'No wires yet.');
  const text = {
    en: `Bench has ${info.parts.length} parts and ${info.wires.length} wires:\n${summary}`,
    te: `బెంచ్‌లో ${info.parts.length} భాగాలు మరియు ${info.wires.length} వైర్లు ఉన్నాయి:\n${summary}`,
    hi: `बेंच पर ${info.parts.length} कंपोनेंट्स और ${info.wires.length} वायर हैं:\n${summary}`,
  }[lang];
  return { text, actions };
}

function ActionList({ actions }: { actions?: AgentAction[] }) {
  if (!actions?.length) return null;
  return (
    <div className="acts" aria-label="Agent actions">
      {actions.map((a, idx) => (
        <span key={idx} className={`act ${a.ok ? 'ok' : 'err'}`} title={a.name}>
          {a.ok ? '✓' : '✕'} {a.summary}
        </span>
      ))}
    </div>
  );
}

export default function Assistant({ partId, systemOverride }: { partId?: string; systemOverride?: string }) {
  const { chat, lang, bench, code } = useApp();
  const S = useApp.getState();
  const t = tr(lang);
  const cur = LANGS.find((l) => l.id === lang)!;
  const [ready, setReady] = useState<{ ok: boolean; why?: string } | null>(null);
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [part, setPart] = useState(''), [liveActs, setLiveActs] = useState<AgentAction[]>([]), [err, setErr] = useState(''), [mic, setMic] = useState(false), [aloud, setAloud] = useState(false), [agent, setAgent] = useState(() => !inArtifact()), [sp, setSp] = useState<Speech>('idle');
  const ctl = useRef<AbortController | null>(null), stopMic = useRef<(() => void) | null>(null), end = useRef<HTMLDivElement>(null), aloudR = useRef(false);
  aloudR.current = aloud;
  const speaker = useMemo(() => new Speaker((s, n) => { setSp(s); if (n) setErr(n); }), []);
  const host = useMemo(() => createAgentHost(), []);
  useEffect(() => { void aiReady().then(setReady); return () => { speaker.stop(); stopMic.current?.(); ctl.current?.abort(); }; }, [speaker]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [chat.length, part, liveActs.length]);

  const send = async (q: string) => {
    if (!q.trim() || busy) return;
    const activeLang = useApp.getState().lang;
    const activeT = tr(activeLang);
    const activeCur = LANGS.find((l) => l.id === activeLang)!;
    speaker.stop(); setErr(''); setText(''); setBusy(true); setPart(''); setLiveActs([]);
    const msgs = [...useApp.getState().chat, { role: 'user' as const, content: q.trim() }];
    S.set({ chat: msgs });

    if (ready && !ready.ok) {
      const localRes = runLocalAgentFallback(q, activeLang, host);
      S.set({ chat: [...msgs, { role: 'assistant', content: localRes.text, actions: localRes.actions }] });
      if (aloudR.current) void speaker.speak(localRes.text, activeCur.bcp);
      setBusy(false);
      return;
    }

    const c = (ctl.current = new AbortController());
    let got = '';
    let acts: AgentAction[] = [];
    try {
      if (agent && !inArtifact()) {
        const res = await askAgent(
          systemOverride ?? AGENT_SYSTEM(LN[activeLang]),
          () => { const st = useApp.getState(); return aiContext(st.bench, st.code, partId); },
          msgs,
          host,
          {
            lang: activeLang,
            onText: (txt) => { got = txt; setPart(txt); },
            onActions: (a) => { acts = a; setLiveActs(a); },
            signal: c.signal,
          },
        );
        S.set({ chat: [...msgs, { role: 'assistant', content: res.text, actions: res.actions }] });
        if (aloudR.current && res.text) void speaker.speak(res.text, activeCur.bcp);
      } else {
        const a = await ask(systemOverride ?? SYSTEM(LN[activeLang]), aiContext(bench, code, partId), msgs, { lang: activeLang, onText: (txt) => { got = txt; setPart(txt); }, signal: c.signal });
        S.set({ chat: [...msgs, { role: 'assistant', content: a }] });
        if (aloudR.current) void speaker.speak(a, activeCur.bcp);
      }
    } catch (e) {
      if (c.signal.aborted) {
        if (got || acts.length) S.set({ chat: [...msgs, { role: 'assistant', content: (got || activeT.stop) + `\n\n${activeT.stoppedMarker}`, actions: acts }] });
      } else {
        setErr(e instanceof AiError ? e.message : activeT.errNoAnswer);
      }
    }
    setPart(''); setLiveActs([]); setBusy(false);
  };
  // Pressing the microphone is the interruption: speech and any answer in progress stop first.
  const talk = () => {
    if (mic) { stopMic.current?.(); return; }
    speaker.stop(); ctl.current?.abort(); setErr('');
    try { setMic(true); setAloud(true); stopMic.current = listen(cur.bcp, { partial: setText, final: (txt) => { setTimeout(() => void send(txt), 60); }, end: (e) => { setMic(false); if (e) setErr(e); } }); } catch { setMic(false); setErr(t.errMicUnavailable); }
  };
  const sketchIn = (txt: string) => /```(?:cpp|c\+\+|arduino|ino|c)\n([\s\S]*?)```/.exec(txt)?.[1];
  return <div className="col chat" lang={lang}>
    <div className="bar"><Tabs label="Answer language" items={LANGS.map((l) => [l.id, l.name])} value={lang} on={(l) => { speaker.stop(); S.set({ lang: l }); }} />
      <span className="sp" />
      {!inArtifact() && <label className="ck" title="Allow the AI agent to add parts, wire pins, edit code, and run checks"><input id="agent-mode" type="checkbox" checked={agent} onChange={(e) => setAgent(e.target.checked)} />{t.agent}</label>}
      <label className="ck"><input id="aloud" type="checkbox" checked={aloud} onChange={(e) => { setAloud(e.target.checked); if (!e.target.checked) speaker.stop(); }} />{t.readAloud}</label></div>
    <div className="log">
      {!chat.length && <div className="pad"><p>{partId ? `${PART[partId]!.name}` : t.assistantIntro}</p>
        <div className="qs">{Q[lang].map((q) => <button key={q} disabled={busy} onClick={() => void send(q)}>{q}</button>)}</div></div>}
      {chat.map((m, i) => { const sk = m.role === 'assistant' ? sketchIn(m.content) : undefined; return <div key={i} className={`msg ${m.role}`}>{m.role === 'user' ? <p>{m.content}</p> : <><ActionList actions={m.actions} /><Md text={m.content} /><div className="mb"><button onClick={() => void speaker.speak(m.content, cur.bcp)}>{t.readAloud}</button>{sk && <button onClick={() => { S.saveVersion('Before the assistant’s code'); S.edit(sk); S.say(t.codeInEditorToast); }}>{t.useThisCode}</button>}</div></>}</div>; })}
      {busy && <div className="msg assistant"><ActionList actions={liveActs} />{part ? <Md text={part} /> : <p className="dim">{liveActs.length ? t.workingOnBench : t.thinking}</p>}</div>}
      <div ref={end} />
    </div>
    {ready && !ready.ok && <p className="note warn">{t.localAgentActiveNote}</p>}
    {err && <p className="note warn" role="status">{err}</p>}
    {sp !== 'idle' && <div className="bar speak" role="status"><span>{sp === 'paused' ? t.paused : t.speaking}</span><span className="sp" />{sp === 'speaking' ? <button onClick={() => speaker.pause()}>{t.pause}</button> : <button onClick={() => speaker.resume()}>{t.resume}</button>}<button onClick={() => speaker.stop()}>{t.stop}</button></div>}
    <form className="ask" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
      {canListen() && <button type="button" className={mic ? 'rec' : ''} onClick={talk} aria-pressed={mic} title="Speak. This also interrupts the assistant.">{mic ? t.listening : t.speak}</button>}
      <input id="ask" value={text} onChange={(e) => setText(e.target.value)} placeholder={agent ? t.agentPlaceholder : t.askPlaceholder} aria-label="Question" autoComplete="off" />
      {busy ? <button type="button" onClick={() => ctl.current?.abort()}>{t.stop}</button> : <button className="pri" disabled={!text.trim()}>{t.send}</button>}
    </form>
  </div>;
}
