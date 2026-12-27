'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type AgentAction, type AgentHost, executeAgentTool } from '@/engine/agent';
import { aiContext } from '@/engine/export';
import { tr } from '@/engine/i18n';
import { type Lang, LANGS } from '@/engine/lessons';
import { PART } from '@/engine/parts';
import { processDocument, retrieveChunks, type UploadedDoc } from '@/engine/rag';
import { answerTopicLocally, generateTopicQuestions, type TopicContext } from '@/engine/topicAssistant';
import { AGENT_SYSTEM, AiError, aiReady, ask, askAgent, type Msg, SYSTEM } from '@/platform/ai';
import { inArtifact } from '@/platform/claude';
import { canListen, listen, Speaker, type Speech } from '@/platform/voice';
import { createAgentHost, useApp } from '@/state/store';
import { copy, Md, Tabs } from './bits';

const LN = { en: 'English', te: 'Telugu (తెలుగు)', hi: 'Hindi (हिन्दी)' };
const Q: Record<Lang, string[]> = {
  en: ['Explain how a buck converter changes voltage from 12V to 5V.', 'Build a blinking LED circuit on GPIO23 and run it', 'Check my wiring and fix any issues', 'Improve this code'],
  te: ['buck converter 12V నుండి 5V కు voltage ను ఎలా మారుస్తుందో వివరించండి.', 'GPIO23 పై బ్లింకింగ్ LED సర్క్యూట్ నిర్మించి రన్ చేయి', 'నా వైరింగ్ చెక్ చేసి సమస్యలను సరిచేయి', 'ఈ కోడ్‌ను మెరుగుపరచు'],
  hi: ['समझाएं कि buck converter 12V से 5V में voltage कैसे बदलता है।', 'GPIO23 पर ब्लिंकिंग LED सर्किट बनाकर चलाओ', 'मेरी वायरिंग जांचो और समस्याएं ठीक करो', 'इस कोड को बेहतर बनाओ'],
};

function runLocalFallback(
  query: string,
  history: Msg[],
  lang: Lang,
  host: AgentHost,
  selectedDoc: UploadedDoc | null,
  topic?: TopicContext,
): { text: string; actions: AgentAction[]; citations: string[] } {
  const q = query.toLowerCase();
  const prevText = history.slice(-4).map((m) => m.content.toLowerCase()).join(' ');
  const actions: AgentAction[] = [];
  const citations: string[] = [];

  const runTool = (name: string, input: Record<string, unknown>) => {
    const r = executeAgentTool(name, input, host);
    actions.push({ name, ok: r.ok, summary: r.summary });
    return r;
  };

  if (selectedDoc && selectedDoc.status === 'Ready') {
    const hits = retrieveChunks(query, [selectedDoc], selectedDoc.id, 3, 0.14);
    if (hits.length > 0) {
      for (const h of hits) citations.push(`${h.chunk.docName} · p.${h.chunk.page} (${h.chunk.section})`);
      const excerpts = hits.map((h) => `- **[p.${h.chunk.page} · ${h.chunk.section}]** ${h.chunk.text}`).join('\n');
      const header = { en: `From **${selectedDoc.name}**:`, te: `**${selectedDoc.name}** డాక్యుమెంట్ నుండి:`, hi: `**${selectedDoc.name}** दस्तावेज़ से:` }[lang];
      return { text: `${header}\n\n${excerpts}`, actions, citations };
    }
  }

  // Topic-first answer when an active course topic is opened
  if (topic) {
    const topicAns = answerTopicLocally(query, topic, history, lang);
    if (topicAns) return { text: topicAns, actions, citations };
  }

  if (q.includes('rag') || q.includes('retrieval')) {
    const text = {
      en: '**RAG (Retrieval-Augmented Generation)** combines a **vector database** and **embedding model** with an **LLM** to ground answers in uploaded documents with citations.',
      te: '**RAG (Retrieval-Augmented Generation)** వెక్టర్ డేటాబేస్ మరియు ఎంబెడింగ్ మోడల్‌ను LLM తో కలిపి డాక్యుమెంట్ ఆధారిత సమాధానాలు ఇస్తుంది.',
      hi: '**RAG (Retrieval-Augmented Generation)** वेक्टर डेटाबेस और एम्बेडिंग मॉडल को LLM के साथ जोड़कर दस्तावेज़-आधारित उत्तर देता है।',
    }[lang];
    return { text, actions, citations };
  }

  if (q.includes('buck') || q.includes('lm2596') || (q.includes('12v') && q.includes('5v'))) {
    const text = {
      en: 'An **LM2596 buck converter** steps 12V DC down to 5V DC using high-frequency switching, an inductor, a catch diode, and an output capacitor ($D \\approx 5/12 \\approx 41.7\\%$).',
      te: '**LM2596 buck converter** స్విచింగ్, ఇండక్టర్, డయోడ్ మరియు కెపాసిటర్‌తో 12V DC ను 5V DC కు తగ్గిస్తుంది.',
      hi: '**LM2596 buck converter** स्विचिंग, इंडक्टर, डायोड और कैपेसिटर से 12V DC को 5V DC में बदलता है।',
    }[lang];
    return { text, actions, citations };
  }

  if (q.includes('gpio') && (q.includes('esp32') || prevText.includes('esp32'))) {
    const text = {
      en: 'On **ESP32 DevKit V1**, GPIOs use **3.3 V logic** (outputs: **GPIO 25, 26, 27, 32, 33**; I²C: **GPIO 21/22**; input-only: **GPIO 34–39**).',
      te: '**ESP32 DevKit V1** GPIO పిన్లు **3.3 V లాజిక్** పై పనిచేస్తాయి (అవుట్‌పుట్: **GPIO 25, 26, 27, 32, 33**; I²C: **GPIO 21/22**; ఇన్‌పుట్ మాత్రమే: **GPIO 34–39**).',
      hi: '**ESP32 DevKit V1** के GPIO **3.3 V लॉजिक** पर चलते हैं (आउटपुट: **GPIO 25, 26, 27, 32, 33**; I²C: **GPIO 21/22**; केवल इनपुट: **GPIO 34–39**)।',
    }[lang];
    return { text, actions, citations };
  }

  if (q.includes('blink') || q.includes('led') || q.includes('gpio23') || q.includes('బ్లింకింగ్') || q.includes('ब्लिंकिंग')) {
    runTool('load_template', { templateId: 'blink' });
    runTool('run_wiring_check', {});
    runTool('regenerate_firmware', {});
    runTool('control_simulation', { action: 'run' });
    const text = {
      en: 'Loaded the Blink LED circuit on ESP32 GPIO23, verified wiring, regenerated firmware, and started the simulation.',
      te: 'ESP32 GPIO23 పై Blink LED సర్క్యూట్ లోడ్ చేసి, వైరింగ్ చెక్ చేసి, సిమ్యులేషన్ ప్రారంభించాను.',
      hi: 'ESP32 GPIO23 पर Blink LED सर्किट लोड किया, वायरिंग जांची और सिमुलेशन शुरू किया।',
    }[lang];
    return { text, actions, citations };
  }

  if (q.includes('check') || q.includes('fix') || q.includes('వైరింగ్') || q.includes('वायरिंग')) {
    const res = runTool('run_wiring_check', {});
    const data = res.data as { findings: Array<{ severity: string; title: string; fix: string }> };
    const list = data.findings.map((f) => `- **${f.severity.toUpperCase()}**: ${f.title} — ${f.fix}`).join('\n');
    const text = data.findings.length
      ? ({ en: `Found ${data.findings.length} finding(s):\n${list}`, te: `వైరింగ్‌లో ${data.findings.length} సమస్య(లు):\n${list}`, hi: `वायरिंग में ${data.findings.length} समस्या(एँ):\n${list}` }[lang])
      : ({ en: 'Wiring check passed with 0 errors.', te: 'వైరింగ్ చెక్‌లో లోపాలు లేవు.', hi: 'वायरिंग जांच में कोई त्रुटि नहीं।' }[lang]);
    return { text, actions, citations };
  }

  const st = runTool('get_bench_state', {});
  const info = st.data as { parts: Array<{ label: string }> };
  const text = {
    en: `Bench has **${info.parts.length} parts**. Start local **Ollama** (\`ollama serve && ollama pull qwen2.5:7b\`) for full LLM answers without an API key.`,
    te: `బెంచ్‌లో **${info.parts.length} భాగాలు** ఉన్నాయి. API కీ లేకుండా పూర్తి AI సమాధానాల కోసం లోకల్ **Ollama** ప్రారంభించండి.`,
    hi: `बेंच पर **${info.parts.length} कंपोनेंट्स** हैं। बिना API कुंजी के पूर्ण AI उत्तरों के लिए लोकल **Ollama** चलाएं।`,
  }[lang];
  return { text, actions, citations };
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

export default function Assistant({ partId, systemOverride, topic }: { partId?: string; systemOverride?: string; topic?: TopicContext }) {
  const { chat: globalChat, lang, bench, code } = useApp();
  const S = useApp.getState();
  const t = tr(lang);
  const cur = LANGS.find((l) => l.id === lang)!;

  // Separate conversation history per topic ID so topics never mix
  const [topicChats, setTopicChats] = useState<Record<string, Msg[]>>({});
  const chat = topic ? (topicChats[topic.id] ?? []) : globalChat;
  const setActiveChat = (next: Msg[]) => {
    if (topic) setTopicChats((prev) => ({ ...prev, [topic.id]: next }));
    else S.set({ chat: next });
  };

  const [ready, setReady] = useState<{ ok: boolean; why?: string; mode?: 'local' | 'cloud' | 'offline'; ollamaModel?: string } | null>(null);
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [part, setPart] = useState(''), [liveActs, setLiveActs] = useState<AgentAction[]>([]), [err, setErr] = useState(''), [mic, setMic] = useState(false), [aloud, setAloud] = useState(false), [agent, setAgent] = useState(() => !inArtifact() && !topic), [sp, setSp] = useState<Speech>('idle');
  const [voiceRate, setVoiceRate] = useState(1);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [hasMic, setHasMic] = useState(false);

  const [docs, setDocs] = useState<UploadedDoc[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const ctl = useRef<AbortController | null>(null), stopMic = useRef<(() => void) | null>(null), end = useRef<HTMLDivElement>(null), aloudR = useRef(false);
  aloudR.current = aloud;
  const speaker = useMemo(() => new Speaker((s, n) => { setSp(s); if (n) setErr(n); }), []);
  const host = useMemo(() => createAgentHost(), []);

  useEffect(() => { setHasMic(canListen()); void aiReady().then(setReady); return () => { speaker.stop(); stopMic.current?.(); ctl.current?.abort(); }; }, [speaker]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [chat.length, part, liveActs.length]);
  useEffect(() => { setShowSuggestions(true); setErr(''); setPart(''); }, [topic?.id]);

  const selectedDoc = docs.find((d) => d.id === selectedDocId) ?? null;

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    for (const file of Array.from(files)) {
      if (file.size > 10 * 1024 * 1024) { setErr(`File "${file.name}" exceeds 10 MB limit.`); continue; }
      const raw = await file.text().catch(() => '');
      const id = Math.random().toString(36).slice(2, 9);
      const doc = processDocument(id, file.name, file.type || file.name.split('.').pop() || 'file', file.size, raw);
      setDocs((prev) => [doc, ...prev]);
      setSelectedDocId(id);
      if (doc.status === 'Failed') setErr(doc.error || 'Document extraction failed.');
    }
  };

  const send = async (q: string) => {
    if (!q.trim() || busy) return;
    const activeLang = useApp.getState().lang;
    const activeT = tr(activeLang);
    const activeCur = LANGS.find((l) => l.id === activeLang)!;
    speaker.stop(); setErr(''); setText(''); setBusy(true); setPart(''); setLiveActs([]);
    const historyBefore = chat;
    const msgs = [...historyBefore, { role: 'user' as const, content: q.trim() }];
    setActiveChat(msgs);

    const hits = selectedDoc && selectedDoc.status === 'Ready' ? retrieveChunks(q, [selectedDoc], selectedDoc.id, 4, 0.14) : [];
    const citations = hits.map((h) => `${h.chunk.docName} · p.${h.chunk.page} (${h.chunk.section})`);
    const ragContext = hits.length
      ? hits.map((h) => `[${h.chunk.docName}, p.${h.chunk.page}, ${h.chunk.section}]: ${h.chunk.text}`).join('\n\n')
      : selectedDoc
        ? `No matching excerpts were found in "${selectedDoc.name}". Begin your answer by stating: "This information was not found in the uploaded document. I can explain it using general engineering knowledge."`
        : undefined;

    if (ready && !ready.ok) {
      const localRes = runLocalFallback(q, historyBefore, activeLang, host, selectedDoc, topic);
      setActiveChat([...msgs, { role: 'assistant', content: localRes.text, actions: localRes.actions, citations: localRes.citations }]);
      if (aloudR.current) void speaker.speak(localRes.text, activeCur.bcp, voiceRate);
      setBusy(false);
      return;
    }

    const c = (ctl.current = new AbortController());
    let got = '';
    let acts: AgentAction[] = [];
    const mode = ready?.mode === 'cloud' ? 'cloud' : 'local';
    try {
      if (agent && !inArtifact()) {
        const res = await askAgent(
          systemOverride ?? AGENT_SYSTEM(LN[activeLang]),
          () => { const st = useApp.getState(); return aiContext(st.bench, st.code, partId); },
          msgs,
          host,
          { lang: activeLang, mode, ragContext, onText: (txt) => { got = txt; setPart(txt); }, onActions: (a) => { acts = a; setLiveActs(a); }, signal: c.signal },
        );
        setActiveChat([...msgs, { role: 'assistant', content: res.text, actions: res.actions, citations }]);
        if (aloudR.current && res.text) void speaker.speak(res.text, activeCur.bcp, voiceRate);
      } else {
        const a = await ask(systemOverride ?? SYSTEM(LN[activeLang]), aiContext(bench, code, partId), msgs, { lang: activeLang, mode, ragContext, onText: (txt) => { got = txt; setPart(txt); }, signal: c.signal });
        setActiveChat([...msgs, { role: 'assistant', content: a, citations }]);
        if (aloudR.current) void speaker.speak(a, activeCur.bcp, voiceRate);
      }
    } catch (e) {
      if (c.signal.aborted) {
        if (got || acts.length) setActiveChat([...msgs, { role: 'assistant', content: (got || activeT.stop) + `\n\n${activeT.stoppedMarker}`, actions: acts, citations }]);
      } else {
        setErr(e instanceof AiError ? e.message : activeT.errNoAnswer);
      }
    }
    setPart(''); setLiveActs([]); setBusy(false);
  };

  const regenerateLast = () => {
    const lastUser = [...chat].reverse().find((m) => m.role === 'user');
    if (lastUser && !busy) void send(lastUser.content);
  };

  const talk = () => {
    if (mic) { stopMic.current?.(); return; }
    speaker.stop(); ctl.current?.abort(); setErr('');
    try { setMic(true); setAloud(true); stopMic.current = listen(cur.bcp, { partial: setText, final: (txt) => { setTimeout(() => void send(txt), 60); }, end: (e) => { setMic(false); if (e) setErr(e); } }); } catch { setMic(false); setErr(t.errMicUnavailable); }
  };

  const clearConversation = () => {
    speaker.stop();
    ctl.current?.abort();
    setText('');
    setErr('');
    setActiveChat([]);
    setShowSuggestions(true);
  };

  const sketchIn = (txt: string) => /```(?:cpp|c\+\+|arduino|ino|c)\n([\s\S]*?)```/.exec(txt)?.[1];
  const activeQuestions = selectedDoc && selectedDoc.suggestedQuestions[lang].length
    ? selectedDoc.suggestedQuestions[lang]
    : topic
      ? generateTopicQuestions(topic, lang)
      : Q[lang];

  return (
    <div
      className="col chat dv-ai-shell"
      lang={lang}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); void handleFiles(e.dataTransfer.files); }}
    >
      {/* Header */}
      <div className="bar dv-ai-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <b style={{ fontSize: 13 }}>AI Engineering Trainer</b>
          {topic && <span className="dv-ai-topic-pill">{topic.title}</span>}
          <span className={`dv-ai-status ${ready?.ok ? 'on' : 'local'}`}>
            {ready?.ok ? (ready.mode === 'local' ? `Ollama (${ready.ollamaModel})` : 'Cloud AI') : 'Topic Tutor'}
          </span>
        </div>
        <span className="sp" />
        <Tabs label="Answer language" items={LANGS.map((l) => [l.id, l.name])} value={lang} on={(l) => { speaker.stop(); S.set({ lang: l }); }} />
        <input ref={fileInputRef} type="file" hidden accept=".pdf,.docx,.doc,.txt,.md,.csv,.xlsx,.pptx,.jpg,.jpeg,.png" onChange={(e) => void handleFiles(e.target.files)} />
        <button type="button" onClick={() => fileInputRef.current?.click()} title="Upload PDF, DOCX, TXT, MD, CSV, XLSX, PPTX, or Image">Upload Doc</button>
        <button type="button" onClick={clearConversation} title="Start a new chat">New Chat</button>
        <button type="button" onClick={clearConversation} title="Clear conversation">Clear</button>
        {!inArtifact() && <label className="ck" title="Allow AI agent to act on the bench"><input id="agent-mode" type="checkbox" checked={agent} onChange={(e) => setAgent(e.target.checked)} />{t.agent}</label>}
        <label className="ck"><input id="aloud" type="checkbox" checked={aloud} onChange={(e) => { setAloud(e.target.checked); if (!e.target.checked) speaker.stop(); }} />{t.readAloud}</label>
      </div>

      {/* Attached Documents Strip */}
      {docs.length > 0 && (
        <div style={{ padding: '6px 10px', borderBottom: '1px solid var(--ln)', background: '#0b1322', fontSize: 12 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            {docs.map((d) => (
              <span key={d.id} className={`act ${d.status === 'Ready' ? 'ok' : 'err'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <button type="button" className="lnk" onClick={() => setSelectedDocId(d.id)} style={{ fontWeight: d.id === selectedDocId ? 700 : 400 }}>
                  {d.name} ({d.chunks.length} chunks · {d.status})
                </button>
                <button type="button" className="lnk" onClick={() => { setDocs((prev) => prev.filter((x) => x.id !== d.id)); if (selectedDocId === d.id) setSelectedDocId(null); }}>×</button>
              </span>
            ))}
            {selectedDoc && selectedDoc.status === 'Ready' && (
              <button type="button" onClick={() => setShowAnalysis(!showAnalysis)} style={{ fontSize: 11, padding: '2px 6px' }}>
                {showAnalysis ? 'Hide Analysis' : 'Document Analysis'}
              </button>
            )}
          </div>
          {showAnalysis && selectedDoc && (
            <div style={{ marginTop: 6, padding: 8, borderRadius: 4, border: '1px solid var(--ln)', background: 'var(--p1)' }}>
              <b>{selectedDoc.analysis.overview}</b>
              <p style={{ margin: '4px 0' }}><b>Summary:</b> {selectedDoc.analysis.summary}</p>
            </div>
          )}
        </div>
      )}

      {/* Conversation Area */}
      <div className="log">
        {!chat.length && (
          <div className="pad">
            <p className="dim">
              {selectedDoc
                ? `Document ready: ${selectedDoc.name}`
                : topic
                  ? `${topic.courseTitle} → ${topic.title}`
                  : partId
                    ? PART[partId]!.name
                    : t.assistantIntro}
            </p>
          </div>
        )}
        {chat.map((m, i) => {
          const sk = m.role === 'assistant' ? sketchIn(m.content) : undefined;
          return (
            <div key={i} className={`msg ${m.role} dv-ai-msg`}>
              {m.role === 'user' ? <p>{m.content}</p> : (
                <>
                  <ActionList actions={m.actions} />
                  <Md text={m.content} />
                  {m.citations && m.citations.length > 0 && (
                    <div className="dim" style={{ fontSize: 11, marginTop: 4 }}>
                      Sources: {m.citations.join(' | ')}
                    </div>
                  )}
                  <div className="mb">
                    <button onClick={() => void speaker.speak(m.content, cur.bcp, voiceRate)}>{t.readAloud}</button>
                    <button onClick={() => void copy(m.content)}>Copy</button>
                    {i === chat.length - 1 && <button onClick={regenerateLast}>Regenerate</button>}
                    {sk && <button onClick={() => { S.saveVersion('Before the assistant’s code'); S.edit(sk); S.say(t.codeInEditorToast); }}>{t.useThisCode}</button>}
                  </div>
                </>
              )}
            </div>
          );
        })}
        {busy && <div className="msg assistant dv-ai-msg"><ActionList actions={liveActs} />{part ? <Md text={part} /> : <p className="dim">{liveActs.length ? t.workingOnBench : t.thinking}</p>}</div>}
        <div ref={end} />
      </div>

      {/* Topic-Specific 5 Suggested Questions above input */}
      <div className="dv-ai-suggest">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: showSuggestions ? 6 : 0 }}>
          <span className="dim" style={{ fontSize: 11 }}>
            {topic ? `${topic.title} — Suggested Questions` : 'Suggested Questions'}
          </span>
          {chat.length > 0 && (
            <button type="button" className="lnk" style={{ fontSize: 11 }} onClick={() => setShowSuggestions(!showSuggestions)}>
              {showSuggestions ? 'Hide' : 'Show (5)'}
            </button>
          )}
        </div>
        {showSuggestions && (
          <div className="qs">
            {activeQuestions.map((q) => (
              <button key={q} disabled={busy} onClick={() => void send(q)}>{q}</button>
            ))}
          </div>
        )}
      </div>

      {err && <p className="note warn" role="status">{err}</p>}
      {sp !== 'idle' && (
        <div className="bar speak" role="status">
          <span>{sp === 'paused' ? t.paused : t.speaking}</span>
          <span className="sp" />
          <select aria-label="Speed" value={voiceRate} onChange={(e) => setVoiceRate(Number(e.target.value))} style={{ width: 'auto', fontSize: 11 }}>
            <option value={0.8}>0.8x</option>
            <option value={1}>1.0x</option>
            <option value={1.25}>1.25x</option>
          </select>
          {sp === 'speaking' ? <button onClick={() => speaker.pause()}>{t.pause}</button> : <button onClick={() => speaker.resume()}>{t.resume}</button>}
          <button onClick={() => speaker.stop()}>{t.stop}</button>
        </div>
      )}

      {/* Message Input */}
      <form className="ask" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        {hasMic && <button type="button" className={mic ? 'rec' : ''} onClick={talk} aria-pressed={mic} title="Speak. This also interrupts the assistant.">{mic ? t.listening : t.speak}</button>}
        <input id="ask" value={text} onChange={(e) => setText(e.target.value)} placeholder={agent ? t.agentPlaceholder : t.askPlaceholder} aria-label="Question" autoComplete="off" />
        {busy ? <button type="button" onClick={() => ctl.current?.abort()}>{t.stop}</button> : <button className="pri" disabled={!text.trim()}>{t.send}</button>}
      </form>
    </div>
  );
}
