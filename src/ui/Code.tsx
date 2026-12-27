'use client';
import Editor, { loader, type OnMount } from '@monaco-editor/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { generate, lintPins } from '@/engine/codegen';
import { download } from '@/platform/download';
import { useApp } from '@/state/store';
import { copy } from './bits';

export default function Code() {
  const { code, bench, edited, error, project } = useApp();
  const S = useApp.getState();
  const [plain, setPlain] = useState(false), [hist, setHist] = useState(false);
  const ed = useRef<Parameters<OnMount> | null>(null);
  const lint = useMemo(() => lintPins(code, bench), [code, bench]);
  const gen = useMemo(() => generate(bench), [bench]);
  useEffect(() => { let on = true; const t = setTimeout(() => on && !ed.current && setPlain(true), 12000); const p = loader.init(); p.catch(() => on && setPlain(true)); return () => { on = false; clearTimeout(t); }; }, []);
  useEffect(() => { const e = ed.current; if (!e) return; const [x, m] = e, model = x.getModel(); if (!model) return;
    m.editor.setModelMarkers(model, 'sketch', error?.line ? [{ severity: 8, message: error.msg, startLineNumber: error.line, endLineNumber: error.line, startColumn: 1, endColumn: 200 }] : []);
    if (error?.line) x.revealLineInCenter(error.line); }, [error]);
  const file = `${project.name.replace(/[^\w -]/g, '').trim().replace(/\s+/g, '_') || 'sketch'}.ino`;
  return <div className="col code">
    <div className="bar">
      <button onClick={() => { if (edited) S.saveVersion('Before regenerating'); S.regenerate(); }} title="Write firmware from the current wiring">Generate from wiring</button>
      <button onClick={() => S.saveVersion(edited ? 'Edited' : 'Generated')}>Keep version</button>
      <button onClick={() => setHist(!hist)} aria-expanded={hist}>History {project.versions.length || ''}</button>
      <span className="sp" />
      <button onClick={async () => S.say((await copy(code)) ? 'Code copied.' : 'Copying was blocked. Select the code and copy it.')}>Copy</button>
      <button onClick={async () => { if (!(await download(file, code))) S.say('Saving files is not available here. Use Copy.'); }}>Save .ino</button>
    </div>
    {hist && <ul className="hist">{project.versions.length ? project.versions.map((v) => <li key={v.at}><span>{new Date(v.at).toLocaleString()} · {v.note}</span><button onClick={() => { S.edit(v.code); setHist(false); }}>Restore</button></li>) : <li>No versions yet. “Keep version” stores a copy of the code.</li>}</ul>}
    {edited && <p className="note">You have edited this code, so wiring changes no longer update it. “Generate from wiring” starts again and keeps your version in History.</p>}
    {error && error.line > 0 && <p className="note bad">{error.msg}</p>}
    {lint.map((l) => <p key={l} className="note warn">{l}</p>)}
    {gen.notes.map((l) => <p key={l} className="note">{l}</p>)}
    <div className="ed">{plain
      ? <textarea id="code-plain" aria-label="Firmware code" spellCheck={false} value={code} onChange={(e) => S.edit(e.target.value)} />
      : <Editor language="cpp" theme="ev" value={code} onChange={(v) => S.edit(v ?? '')} loading={<p className="pad">Loading the editor…</p>}
        beforeMount={(m) => m.editor.defineTheme('ev', { base: 'vs-dark', inherit: true, rules: [{ token: 'keyword', foreground: '5aa9ff' }, { token: 'number', foreground: 'ffb38a' }, { token: 'comment', foreground: '7f8ea3' }, { token: 'string', foreground: '9fd8a8' }], colors: { 'editor.background': '#121a27', 'editorLineNumber.foreground': '#55647a', 'editor.lineHighlightBackground': '#1a2536' } })}
        onMount={(e, m) => { ed.current = [e, m]; }} options={{ minimap: { enabled: false }, fontSize: 13.5, fontFamily: '"IBM Plex Mono", ui-monospace, monospace', automaticLayout: true, scrollBeyondLastLine: false, tabSize: 2, padding: { top: 10 }, fixedOverflowWidgets: true, accessibilitySupport: 'auto' }} />}</div>
  </div>;
}
