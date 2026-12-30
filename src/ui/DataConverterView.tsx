'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  bytesToBase64,
  bytesToBinaryString,
  bytesToDecimalString,
  bytesToHexString,
  countTextStats,
  decodeBytesToText,
  DEFAULT_FORMAT_OPTIONS,
  encodeTextToBytes,
  parseBase64ToBytes,
  parseBinaryToBytes,
  parseDecimalToBytes,
  parseHexToBytes,
  type FormatOptions,
} from '@/engine/converter/codecs';
import { computeDigest, DIGEST_ALGORITHMS, type DigestAlgorithm } from '@/engine/converter/hashes';
import { appendRtuCrc, bytesToHex, hexToBytes, verifyRtuCrc } from '@/engine/modbus/crc';
import { explainRtuFrame, parseRtuResponse } from '@/engine/modbus/protocol';
import { download } from '@/platform/download';
import { useApp } from '@/state/store';
import { copy } from './bits';

type ConverterTab = 'converter' | 'checksum' | 'history' | 'docs' | 'settings';

interface HistoryEntry {
  id: string;
  at: number;
  text: string;
  hex: string;
  base64: string;
  algorithm: DigestAlgorithm;
  digest: string;
}

const HISTORY_KEY = 'ev_converter_history_v1';
const HISTORY_ENABLED_KEY = 'ev_converter_history_enabled_v1';

export default function DataConverterView() {
  const S = useApp.getState();
  const [tab, setTab] = useState<ConverterTab>('converter');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [autoConvert, setAutoConvert] = useState(true);
  const [opts, setOpts] = useState<FormatOptions>(DEFAULT_FORMAT_OPTIONS);

  // 6-panel states
  const [textVal, setTextVal] = useState('HELLO');
  const [binaryVal, setBinaryVal] = useState('01001000 01000101 01001100 01001100 01001111');
  const [hexVal, setHexVal] = useState('48 45 4C 4C 4F');
  const [base64Val, setBase64Val] = useState('SEVMTE8=');
  const [decimalVal, setDecimalVal] = useState('72 69 76 76 79');
  const [alg, setAlg] = useState<DigestAlgorithm>('CRC32');
  const [digestVal, setDigestVal] = useState('');
  const [panelErr, setPanelErr] = useState<Record<string, string>>({});

  // History (privacy-first: disabled by default)
  const [historyEnabled, setHistoryEnabled] = useState<boolean>(() => {
    try { return typeof localStorage !== 'undefined' && localStorage.getItem(HISTORY_ENABLED_KEY) === 'true'; } catch { return false; }
  });
  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(HISTORY_KEY) : null;
      return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
    } catch { return []; }
  });

  // Modbus CRC16 & Packet Analyzer state
  const [mbRequestHex, setMbRequestHex] = useState('01 03 00 00 00 02 C4 0B');
  const [mbResponseHex, setMbResponseHex] = useState('01 03 04 09 00 04 E2 3B 7D');
  const [mbPayloadToSign, setMbPayloadToSign] = useState('01 03 00 00 00 02');

  useEffect(() => {
    try { localStorage.setItem(HISTORY_ENABLED_KEY, String(historyEnabled)); } catch { /* ignore */ }
  }, [historyEnabled]);

  useEffect(() => {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 50))); } catch { /* ignore */ }
  }, [history]);

  const applyBytesToAll = useCallback((bytes: Uint8Array, nextText?: string) => {
    if (nextText !== undefined) setTextVal(nextText);
    setBinaryVal(bytesToBinaryString(bytes, opts.binarySeparator));
    setHexVal(bytesToHexString(bytes, opts.hexCase, opts.hexSeparator));
    setBase64Val(bytesToBase64(bytes));
    setDecimalVal(bytesToDecimalString(bytes, opts.decimalSeparator));
  }, [opts]);

  const encodeFromText = useCallback(async (src = textVal) => {
    const res = encodeTextToBytes(src, opts.encoding);
    if (!res.ok || !res.value) {
      setPanelErr((p) => ({ ...p, text: res.error ?? 'Encoding failed.' }));
      return;
    }
    setPanelErr({});
    applyBytesToAll(res.value);
    const d = await computeDigest(alg, res.value);
    setDigestVal(d);
  }, [textVal, opts.encoding, applyBytesToAll, alg]);

  // Auto-convert when enabled and text changes (guard very large inputs > 250KB)
  useEffect(() => {
    if (!autoConvert || textVal.length > 250_000) return;
    void encodeFromText(textVal);
  }, [textVal, autoConvert, encodeFromText]);

  const decodePanel = async (kind: 'binary' | 'hex' | 'base64' | 'decimal') => {
    const res =
      kind === 'binary'
        ? parseBinaryToBytes(binaryVal)
        : kind === 'hex'
          ? parseHexToBytes(hexVal)
          : kind === 'base64'
            ? parseBase64ToBytes(base64Val)
            : parseDecimalToBytes(decimalVal);

    if (!res.ok || !res.value) {
      setPanelErr((p) => ({ ...p, [kind]: res.error ?? 'Invalid input.' }));
      return;
    }
    const textRes = decodeBytesToText(res.value, opts.encoding);
    if (!textRes.ok) {
      setPanelErr((p) => ({ ...p, [kind]: textRes.error ?? 'Text decode error.' }));
      return;
    }
    setPanelErr({});
    applyBytesToAll(res.value, textRes.value);
    const d = await computeDigest(alg, res.value);
    setDigestVal(d);
  };

  const generateDigest = async () => {
    const res = encodeTextToBytes(textVal, opts.encoding);
    if (!res.ok || !res.value) {
      setPanelErr((p) => ({ ...p, digest: res.error ?? 'Invalid text input.' }));
      return;
    }
    setPanelErr((p) => ({ ...p, digest: '' }));
    const d = await computeDigest(alg, res.value);
    setDigestVal(d);
  };

  const saveToHistory = () => {
    const entry: HistoryEntry = {
      id: `conv-${Date.now().toString(36)}`,
      at: Date.now(),
      text: textVal.slice(0, 500),
      hex: hexVal.slice(0, 500),
      base64: base64Val.slice(0, 500),
      algorithm: alg,
      digest: digestVal,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 50));
    S.say('Saved conversion to history.');
  };

  const stats = useMemo(() => {
    const enc = encodeTextToBytes(textVal, opts.encoding);
    return countTextStats(textVal, enc.value ?? new Uint8Array(0));
  }, [textVal, opts.encoding]);

  const algMeta = DIGEST_ALGORITHMS[alg];

  // Modbus packet analysis
  const mbReqAnalysis = useMemo(() => {
    const bytes = hexToBytes(mbRequestHex);
    const crc = verifyRtuCrc(bytes);
    const fields = explainRtuFrame(bytes, 'tx');
    return { bytes, crc, fields };
  }, [mbRequestHex]);

  const mbRespAnalysis = useMemo(() => {
    const bytes = hexToBytes(mbResponseHex);
    const parsed = parseRtuResponse(bytes);
    const fields = explainRtuFrame(bytes, 'rx');
    return { bytes, parsed, fields };
  }, [mbResponseHex]);

  const mbSignedFrame = useMemo(() => {
    const raw = hexToBytes(mbPayloadToSign);
    if (raw.length < 2) return '';
    return bytesToHex(appendRtuCrc(raw));
  }, [mbPayloadToSign]);

  return (
    <div className="mb-shell" data-mb-theme={theme}>
      {/* Top Bar */}
      <header className="mb-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="mb-logo" style={{ background: '#0f766e' }}>DC</span>
          <div>
            <strong>Binary-Hexadecimal-Decimal-Base64 Converter</strong>
            <small className="dim">Local Browser Encoding, Cryptographic Digests &amp; Modbus CRC-16 Analysis</small>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <label className="ck" style={{ padding: '3px 10px', border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={autoConvert} onChange={(e) => setAutoConvert(e.target.checked)} />
            <span>Auto Convert</span>
          </label>
          <button type="button" onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}>
            {theme === 'dark' ? '☀ Light' : '🌙 Dark'}
          </button>
          <button type="button" className="pri" onClick={saveToHistory}>Save Snapshot</button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="mb-nav" aria-label="Data Converter Sections">
        {(
          [
            ['converter', 'Converter (6-Panel)'],
            ['checksum', 'Checksum & Modbus CRC16'],
            ['history', `History (${history.length})`],
            ['docs', 'Documentation'],
            ['settings', 'Settings'],
          ] as Array<[ConverterTab, string]>
        ).map(([id, lbl]) => (
          <button key={id} type="button" className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{lbl}</button>
        ))}
      </nav>

      <div className="mb-body">
        {tab === 'converter' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Stats & Quick Export Bar */}
            <div className="mb-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: '10px 14px' }}>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
                <span>Encoding: <strong>{opts.encoding.toUpperCase()}</strong></span>
                <span>Characters: <strong>{stats.characters}</strong></span>
                <span>Bytes: <strong>{stats.bytes}</strong></span>
                <span>Bits: <strong>{stats.bits}</strong></span>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" onClick={() => download('converted_data.json', JSON.stringify({ text: textVal, binary: binaryVal, hex: hexVal, base64: base64Val, decimal: decimalVal, algorithm: alg, digest: digestVal }, null, 2))}>
                  Download JSON
                </button>
                <button type="button" onClick={() => { setTextVal(''); setBinaryVal(''); setHexVal(''); setBase64Val(''); setDecimalVal(''); setDigestVal(''); setPanelErr({}); }}>
                  Clear All
                </button>
              </div>
            </div>

            {/* 6-Panel Responsive Grid (3x2 Desktop, 2x3 Tablet, 1x6 Mobile) */}
            <div className="dc-grid">
              {/* Panel 1: TEXT */}
              <section className="mb-card dc-panel">
                <div className="dc-head"><strong>1. TEXT ({opts.encoding.toUpperCase()})</strong></div>
                <textarea rows={5} value={textVal} onChange={(e) => setTextVal(e.target.value)} placeholder="Enter plain text or Unicode…" />
                {panelErr.text && <small style={{ color: 'var(--red)' }}>{panelErr.text}</small>}
                <div className="dc-actions">
                  <button type="button" className="pri" onClick={() => void encodeFromText()}>Encode</button>
                  <button type="button" onClick={() => copy(textVal)}>Copy</button>
                  <button type="button" onClick={() => setTextVal('')}>Clear</button>
                </div>
              </section>

              {/* Panel 2: BINARY */}
              <section className="mb-card dc-panel">
                <div className="dc-head"><strong>2. BINARY</strong></div>
                <textarea rows={5} value={binaryVal} onChange={(e) => setBinaryVal(e.target.value)} placeholder="01001000 01000101…" style={{ fontFamily: 'var(--m)' }} />
                {panelErr.binary && <small style={{ color: 'var(--red)' }}>{panelErr.binary}</small>}
                <div className="dc-actions">
                  <button type="button" className="pri" onClick={() => void decodePanel('binary')}>Decode</button>
                  <button type="button" onClick={() => copy(binaryVal)}>Copy</button>
                  <button type="button" onClick={() => setBinaryVal('')}>Clear</button>
                </div>
              </section>

              {/* Panel 3: HEXADECIMAL */}
              <section className="mb-card dc-panel">
                <div className="dc-head"><strong>3. HEXADECIMAL</strong></div>
                <textarea rows={5} value={hexVal} onChange={(e) => setHexVal(e.target.value)} placeholder="48 45 4C 4C 4F" style={{ fontFamily: 'var(--m)' }} />
                {panelErr.hex && <small style={{ color: 'var(--red)' }}>{panelErr.hex}</small>}
                <div className="dc-actions">
                  <button type="button" className="pri" onClick={() => void decodePanel('hex')}>Decode</button>
                  <button type="button" onClick={() => copy(hexVal)}>Copy</button>
                  <button type="button" onClick={() => setHexVal('')}>Clear</button>
                </div>
              </section>

              {/* Panel 4: BASE64 */}
              <section className="mb-card dc-panel">
                <div className="dc-head"><strong>4. BASE64</strong></div>
                <textarea rows={5} value={base64Val} onChange={(e) => setBase64Val(e.target.value)} placeholder="SEVMTE8=" style={{ fontFamily: 'var(--m)' }} />
                {panelErr.base64 && <small style={{ color: 'var(--red)' }}>{panelErr.base64}</small>}
                <div className="dc-actions">
                  <button type="button" className="pri" onClick={() => void decodePanel('base64')}>Decode</button>
                  <button type="button" onClick={() => copy(base64Val)}>Copy</button>
                  <button type="button" onClick={() => setBase64Val('')}>Clear</button>
                </div>
              </section>

              {/* Panel 5: DECIMAL */}
              <section className="mb-card dc-panel">
                <div className="dc-head"><strong>5. DECIMAL (Bytes 0–255)</strong></div>
                <textarea rows={5} value={decimalVal} onChange={(e) => setDecimalVal(e.target.value)} placeholder="72 69 76 76 79" style={{ fontFamily: 'var(--m)' }} />
                {panelErr.decimal && <small style={{ color: 'var(--red)' }}>{panelErr.decimal}</small>}
                <div className="dc-actions">
                  <button type="button" className="pri" onClick={() => void decodePanel('decimal')}>Decode</button>
                  <button type="button" onClick={() => copy(decimalVal)}>Copy</button>
                  <button type="button" onClick={() => setDecimalVal('')}>Clear</button>
                </div>
              </section>

              {/* Panel 6: MESSAGE DIGEST / CHECKSUM */}
              <section className="mb-card dc-panel">
                <div className="dc-head" style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <strong>6. DIGEST / CHECKSUM</strong>
                  <select value={alg} onChange={(e) => setAlg(e.target.value as DigestAlgorithm)} style={{ padding: '2px 6px', minHeight: 28 }}>
                    {Object.values(DIGEST_ALGORITHMS).map((a) => (
                      <option key={a.id} value={a.id}>{a.id}</option>
                    ))}
                  </select>
                </div>
                <textarea rows={3} readOnly value={digestVal} style={{ fontFamily: 'var(--m)' }} />
                <small className="dim">{algMeta.kind} · {algMeta.bitLength}-bit ({algMeta.hexLength} hex chars)</small>
                <small className="dim">{algMeta.securityNote}</small>
                <div className="dc-actions">
                  <button type="button" className="pri" onClick={() => void generateDigest()}>Generate</button>
                  <button type="button" onClick={() => copy(digestVal)}>Copy</button>
                  <button type="button" onClick={() => setDigestVal('')}>Clear</button>
                </div>
              </section>
            </div>
          </div>
        )}

        {tab === 'checksum' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <section className="mb-card">
              <h2 style={{ margin: '0 0 6px' }}>Modbus RTU CRC-16 Calculator &amp; Packet Analyzer</h2>
              <p className="dim">Validates raw Modbus RTU frames using CRC-16/MODBUS (0xA001, LSB-first wire order).</p>

              <div className="mb-grid-2" style={{ marginTop: 10 }}>
                <div className="mb-subcard">
                  <h3 style={{ marginTop: 0 }}>Append CRC-16/MODBUS</h3>
                  <small className="dim">Enter payload bytes without CRC (e.g. 01 03 00 00 00 02):</small>
                  <input value={mbPayloadToSign} onChange={(e) => setMbPayloadToSign(e.target.value)} style={{ width: '100%', marginTop: 6, fontFamily: 'var(--m)' }} />
                  <div style={{ marginTop: 8 }}>
                    <small className="dim">Complete RTU Frame:</small>
                    <pre className="ser" style={{ borderRadius: 5, marginTop: 4 }}>{mbSignedFrame || 'Enter at least 2 hex bytes'}</pre>
                  </div>
                </div>

                <div className="mb-subcard">
                  <h3 style={{ marginTop: 0 }}>Analyze Request Frame</h3>
                  <input value={mbRequestHex} onChange={(e) => setMbRequestHex(e.target.value)} style={{ width: '100%', fontFamily: 'var(--m)' }} />
                  <div className={`note ${mbReqAnalysis.crc.valid ? '' : 'bad'}`} style={{ marginTop: 8, borderRadius: 5 }}>
                    CRC-16: Received <code>0x{mbReqAnalysis.crc.receivedWord.toString(16).toUpperCase().padStart(4, '0')}</code> · Calculated <code>0x{mbReqAnalysis.crc.calculatedWord.toString(16).toUpperCase().padStart(4, '0')}</code> · <strong>{mbReqAnalysis.crc.valid ? 'VALID' : 'INVALID'}</strong>
                  </div>
                  <table className="tb" style={{ marginTop: 8 }}>
                    <thead><tr><th>Field</th><th>Hex</th><th>Meaning</th></tr></thead>
                    <tbody>
                      {mbReqAnalysis.fields.map((f, i) => (
                        <tr key={i}><td>{f.label}</td><td><code>{f.hex}</code></td><td>{f.meaning}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="mb-subcard" style={{ marginTop: 12 }}>
                <h3 style={{ marginTop: 0 }}>Response Frame Comparison</h3>
                <input value={mbResponseHex} onChange={(e) => setMbResponseHex(e.target.value)} style={{ width: '100%', fontFamily: 'var(--m)' }} />
                <div className={`note ${mbRespAnalysis.parsed.valid ? '' : 'bad'}`} style={{ marginTop: 8, borderRadius: 5 }}>
                  Status: <strong>{mbRespAnalysis.parsed.valid ? 'VALID FRAME' : mbRespAnalysis.parsed.error}</strong>
                </div>
                <table className="tb" style={{ marginTop: 8 }}>
                  <thead><tr><th>Field</th><th>Hex</th><th>Meaning</th></tr></thead>
                  <tbody>
                    {mbRespAnalysis.fields.map((f, i) => (
                      <tr key={i}><td>{f.label}</td><td><code>{f.hex}</code></td><td>{f.meaning}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {tab === 'history' && (
          <section className="mb-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={{ margin: 0 }}>Conversion History</h2>
                <small className="dim">Privacy-first: automatic history is disabled by default unless enabled in Settings or saved manually.</small>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={() => download('converter_history.json', JSON.stringify(history, null, 2))} disabled={history.length === 0}>Export History</button>
                <button type="button" className="dng" onClick={() => setHistory([])} disabled={history.length === 0}>Clear History</button>
              </div>
            </div>
            {history.length === 0 ? (
              <p className="dim" style={{ marginTop: 12 }}>No saved conversions yet. Click &ldquo;Save Snapshot&rdquo; in the top bar to store a conversion.</p>
            ) : (
              <ul className="sv" style={{ marginTop: 10 }}>
                {history.map((h) => (
                  <li key={h.id}>
                    <span>
                      <strong>{h.text || '(empty)'}</strong>
                      <small className="dim">{new Date(h.at).toLocaleString()} · {h.algorithm}: <code>{h.digest}</code></small>
                    </span>
                    <button type="button" onClick={() => { setTextVal(h.text); setTab('converter'); }}>Reuse</button>
                    <button type="button" className="dng" onClick={() => setHistory((prev) => prev.filter((x) => x.id !== h.id))}>Delete</button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {tab === 'docs' && (
          <section className="mb-card">
            <h2>Encoding, Checksums &amp; Hash Reference</h2>
            <ul>
              <li><strong>UTF-8 vs ASCII:</strong> ASCII covers 7-bit characters (0–127, 1 byte/char). UTF-8 is variable-length (1–4 bytes per Unicode code point), so 1 character does not always equal 1 byte.</li>
              <li><strong>CRC-32 &amp; CRC-16/MODBUS:</strong> Cyclic Redundancy Checks detect accidental transmission noise. They are <em>not</em> cryptographic hashes.</li>
              <li><strong>MD5 &amp; SHA-1:</strong> Legacy 128-bit and 160-bit digests provided for compatibility and protocol learning. Do not use them for passwords or modern security.</li>
              <li><strong>RIPEMD-128 &amp; GOST R 34.11-94:</strong> Implemented locally in the browser using standard ISO/IEC 10118-3 and RFC 4357 CryptoPro parameters.</li>
            </ul>
          </section>
        )}

        {tab === 'settings' && (
          <section className="mb-card">
            <h2>Converter Formatting &amp; Privacy Settings</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginTop: 10 }}>
              <label>
                <small className="dim">Text Encoding</small>
                <select value={opts.encoding} onChange={(e) => setOpts((o) => ({ ...o, encoding: e.target.value as any }))} style={{ width: '100%' }}>
                  <option value="utf-8">UTF-8 (Unicode)</option>
                  <option value="ascii">7-Bit ASCII (Strict)</option>
                </select>
              </label>
              <label>
                <small className="dim">Hex Case</small>
                <select value={opts.hexCase} onChange={(e) => setOpts((o) => ({ ...o, hexCase: e.target.value as any }))} style={{ width: '100%' }}>
                  <option value="upper">Uppercase (48 45)</option>
                  <option value="lower">Lowercase (48 45)</option>
                </select>
              </label>
              <label>
                <small className="dim">Hex Separator</small>
                <select value={opts.hexSeparator} onChange={(e) => setOpts((o) => ({ ...o, hexSeparator: e.target.value as any }))} style={{ width: '100%' }}>
                  <option value="space">Space</option>
                  <option value="none">None</option>
                  <option value="comma">Comma</option>
                  <option value="colon">Colon (:)</option>
                </select>
              </label>
              <label>
                <small className="dim">Binary Separator</small>
                <select value={opts.binarySeparator} onChange={(e) => setOpts((o) => ({ ...o, binarySeparator: e.target.value as any }))} style={{ width: '100%' }}>
                  <option value="space">Space (8-bit groups)</option>
                  <option value="none">None</option>
                </select>
              </label>
              <label>
                <small className="dim">Decimal Separator</small>
                <select value={opts.decimalSeparator} onChange={(e) => setOpts((o) => ({ ...o, decimalSeparator: e.target.value as any }))} style={{ width: '100%' }}>
                  <option value="space">Space</option>
                  <option value="comma">Comma</option>
                </select>
              </label>
            </div>
            <label className="ck" style={{ marginTop: 14 }}>
              <input type="checkbox" checked={historyEnabled} onChange={(e) => setHistoryEnabled(e.target.checked)} />
              <span>Allow storing conversion snapshots locally in browser history</span>
            </label>
          </section>
        )}
      </div>
    </div>
  );
}
