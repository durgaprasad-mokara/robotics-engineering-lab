'use client';
import type { DiagramKind } from '@/engine/coursesAZ_samples';

export type AnyDiagramKind = DiagramKind | 'converter' | 'microcontroller' | 'sensor' | 'protocol' | 'iot' | 'motor' | 'plc' | 'testing';

export default function TopicDiagram({ kind, caption }: { kind: AnyDiagramKind; caption: string }) {
  return (
    <figure style={{ margin: '10px 0', padding: 12, border: '1px solid var(--ln)', borderRadius: 8, background: '#0b1322' }}>
      <svg viewBox="0 0 420 150" width="100%" height="150" role="img" aria-label={caption}>
        {kind === 'electricity' && (
          <>
            <rect x="30" y="45" width="70" height="60" rx="6" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
            <text x="65" y="72" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">5V DC</text>
            <text x="65" y="88" textAnchor="middle" fill="#94a3b8" fontSize="9">Source</text>
            <line x1="100" y1="55" x2="185" y2="55" stroke="#ef4444" strokeWidth="3" />
            <line x1="185" y1="55" x2="215" y2="42" stroke="#f97316" strokeWidth="3" />
            <text x="200" y="34" textAnchor="middle" fill="#f97316" fontSize="10">Switch</text>
            <line x1="215" y1="55" x2="310" y2="55" stroke="#ef4444" strokeWidth="3" />
            <circle cx="335" cy="75" r="24" fill="#1e293b" stroke="#22c55e" strokeWidth="2" />
            <text x="335" y="79" textAnchor="middle" fill="#86efac" fontSize="11" fontWeight="700">LOAD</text>
            <line x1="335" y1="99" x2="335" y2="118" stroke="#94a3b8" strokeWidth="3" />
            <line x1="335" y1="118" x2="65" y2="118" stroke="#94a3b8" strokeWidth="3" />
            <line x1="65" y1="118" x2="65" y2="105" stroke="#94a3b8" strokeWidth="3" />
            <text x="200" y="138" textAnchor="middle" fill="#cbd5e1" fontSize="10">Closed Loop: e⁻ flow &amp; energy transfer</text>
          </>
        )}
        {kind === 'voltage' && (
          <>
            <rect x="40" y="35" width="90" height="80" rx="6" fill="#1e293b" stroke="#ef4444" strokeWidth="2" />
            <text x="85" y="65" textAnchor="middle" fill="#fca5a5" fontSize="12" fontWeight="700">+5.0 V</text>
            <text x="85" y="95" textAnchor="middle" fill="#94a3b8" fontSize="11">0 V (GND)</text>
            <line x1="130" y1="55" x2="250" y2="55" stroke="#ef4444" strokeWidth="3" />
            <line x1="130" y1="95" x2="250" y2="95" stroke="#94a3b8" strokeWidth="3" />
            <circle cx="290" cy="75" r="28" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
            <text x="290" y="72" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="700">V</text>
            <text x="290" y="88" textAnchor="middle" fill="#86efac" fontSize="10">5.00 V</text>
            <line x1="250" y1="55" x2="262" y2="68" stroke="#ef4444" strokeWidth="2.5" />
            <line x1="250" y1="95" x2="262" y2="82" stroke="#94a3b8" strokeWidth="2.5" />
            <text x="210" y="135" textAnchor="middle" fill="#cbd5e1" fontSize="10">Voltmeter always connected in PARALLEL</text>
          </>
        )}
        {kind === 'current' && (
          <>
            <rect x="30" y="45" width="70" height="60" rx="6" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
            <text x="65" y="78" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">5V</text>
            <line x1="100" y1="55" x2="170" y2="55" stroke="#ef4444" strokeWidth="3" />
            <circle cx="195" cy="55" r="20" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
            <text x="195" y="59" textAnchor="middle" fill="#fbbf24" fontSize="12" fontWeight="700">A</text>
            <line x1="215" y1="55" x2="310" y2="55" stroke="#ef4444" strokeWidth="3" />
            <rect x="310" y="40" width="60" height="70" rx="6" fill="#1e293b" stroke="#22c55e" strokeWidth="2" />
            <text x="340" y="78" textAnchor="middle" fill="#86efac" fontSize="11">LOAD</text>
            <line x1="340" y1="110" x2="340" y2="122" stroke="#94a3b8" strokeWidth="3" />
            <line x1="340" y1="122" x2="65" y2="122" stroke="#94a3b8" strokeWidth="3" />
            <line x1="65" y1="122" x2="65" y2="105" stroke="#94a3b8" strokeWidth="3" />
            <text x="200" y="140" textAnchor="middle" fill="#cbd5e1" fontSize="10">Ammeter in SERIES (I = Q / t)</text>
          </>
        )}
        {kind === 'resistance' && (
          <>
            <text x="45" y="78" fill="#fca5a5" fontSize="12" fontWeight="700">5V</text>
            <line x1="70" y1="74" x2="125" y2="74" stroke="#ef4444" strokeWidth="3" />
            <rect x="125" y="56" width="90" height="36" rx="4" fill="#d97706" stroke="#fbbf24" strokeWidth="2" />
            <rect x="142" y="56" width="8" height="36" fill="#dc2626" />
            <rect x="158" y="56" width="8" height="36" fill="#dc2626" />
            <rect x="174" y="56" width="8" height="36" fill="#78350f" />
            <text x="170" y="45" textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="700">R = 220 Ω</text>
            <line x1="215" y1="74" x2="290" y2="74" stroke="#f97316" strokeWidth="3" />
            <circle cx="315" cy="74" r="18" fill="#dc2626" stroke="#fca5a5" strokeWidth="2" />
            <text x="315" y="78" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700">LED</text>
            <line x1="333" y1="74" x2="375" y2="74" stroke="#94a3b8" strokeWidth="3" />
            <text x="385" y="78" fill="#94a3b8" fontSize="11">GND</text>
            <text x="210" y="128" textAnchor="middle" fill="#cbd5e1" fontSize="10">I = (5 V − 2 V) / 220 Ω = 13.6 mA</text>
          </>
        )}
        {kind === 'ac-dc' && (
          <>
            <line x1="30" y1="75" x2="190" y2="75" stroke="#475569" strokeWidth="1.5" />
            <path d="M 30 75 Q 50 20 70 75 T 110 75 T 150 75 T 190 75" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
            <text x="110" y="24" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="700">AC (50 Hz, 230V RMS)</text>
            <line x1="230" y1="95" x2="390" y2="95" stroke="#475569" strokeWidth="1.5" />
            <line x1="230" y1="45" x2="390" y2="45" stroke="#22c55e" strokeWidth="3" />
            <text x="310" y="24" textAnchor="middle" fill="#22c55e" fontSize="11" fontWeight="700">DC (Constant +5V)</text>
            <text x="210" y="135" textAnchor="middle" fill="#cbd5e1" fontSize="10">AC alternates polarity; DC stays constant</text>
          </>
        )}
        {(kind === 'converter' || kind === 'microcontroller' || kind === 'sensor' || kind === 'protocol' || kind === 'iot' || kind === 'motor' || kind === 'plc' || kind === 'testing' || kind === 'generic') && (
          <>
            <rect x="24" y="45" width="90" height="54" rx="6" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
            <text x="69" y="70" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">INPUT</text>
            <text x="69" y="86" textAnchor="middle" fill="#94a3b8" fontSize="9">Supply / Signal</text>
            <line x1="114" y1="72" x2="155" y2="72" stroke="#f97316" strokeWidth="3" />
            <rect x="155" y="38" width="110" height="68" rx="6" fill="#1e3a5f" stroke="#60a5fa" strokeWidth="2" />
            <text x="210" y="68" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700">{kind.toUpperCase()}</text>
            <text x="210" y="86" textAnchor="middle" fill="#93c5fd" fontSize="9">Control &amp; Protection</text>
            <line x1="265" y1="72" x2="306" y2="72" stroke="#22c55e" strokeWidth="3" />
            <rect x="306" y="45" width="90" height="54" rx="6" fill="#1e293b" stroke="#22c55e" strokeWidth="2" />
            <text x="351" y="70" textAnchor="middle" fill="#86efac" fontSize="11" fontWeight="700">OUTPUT</text>
            <text x="351" y="86" textAnchor="middle" fill="#94a3b8" fontSize="9">Load / Telemetry</text>
            <text x="210" y="134" textAnchor="middle" fill="#cbd5e1" fontSize="10">Industrial Signal &amp; Power Architecture</text>
          </>
        )}
      </svg>
      <figcaption className="dim" style={{ fontSize: 12, marginTop: 6 }}>{caption}</figcaption>
    </figure>
  );
}
