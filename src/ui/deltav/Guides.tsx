'use client';
import { DV_LABS } from '@/engine/deltav/curriculum';
import { WIRE_COLORS, type WireColor } from '@/engine/deltav/types';
import { useDeltaV } from '@/state/deltavStore';

export default function Guides() {
  const { setPage } = useDeltaV();

  return (
    <div className="page">
      <header className="ph">
        <div>
          <h1>Standards, Lab Guides &amp; Safety Reference</h1>
          <p>IEC 81346 · IEC 60617 · IEC 60898 · IEC 61008 · Indian Wiring Colour Code</p>
        </div>
        <button onClick={() => setPage('home')}>← Back to GridLab Home</button>
      </header>

      <section style={{ marginBottom: 24 }}>
        <h2>Indian Wiring Colour Conventions (Educational Simulator)</h2>
        <table>
          <thead>
            <tr><th>Connection</th><th>Colour</th><th>Usage</th></tr>
          </thead>
          <tbody>
            {(Object.keys(WIRE_COLORS) as WireColor[]).map((k) => (
              <tr key={k}>
                <td><b>{WIRE_COLORS[k].label}</b></td>
                <td>
                  <span style={{ display: 'inline-block', width: 14, height: 14, background: WIRE_COLORS[k].hex, borderRadius: 3, verticalAlign: 'middle', marginRight: 6 }} />
                  {k}
                </td>
                <td>{WIRE_COLORS[k].desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2>Applicable Technical Standards</h2>
        <ul>
          <li><b>IEC 81346:</b> Reference designation systems (`Q` switching/breakers, `F` protection/OLR, `K` contactors/relays, `S` pushbuttons/switches, `H` indicator lamps, `M` motors, `X` terminals, `G` supplies).</li>
          <li><b>IEC 60617:</b> Graphical symbols for electrical diagrams.</li>
          <li><b>IEC 60898:</b> Miniature Circuit Breakers (MCBs) for overcurrent protection.</li>
          <li><b>IEC 61008:</b> Residual Current Circuit Breakers (RCCBs) without integral overcurrent protection.</li>
        </ul>
        <p className="note warn">
          Note: Educational simulation models do not automatically guarantee compliance with every Indian Electricity Rules / CEA / IS installation requirement. Always consult applicable standards, manufacturer datasheets, and licensed engineers for real installations.
        </p>
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2>All 7 Laboratory Guides</h2>
        <div className="dv-lab-grid">
          {DV_LABS.map((lab) => (
            <div key={lab.id} className="dv-lab-card">
              <h3>{lab.name} Guide</h3>
              <p>{lab.guideSummary}</p>
            </div>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2>Safety Guide, Privacy Policy &amp; Terms of Use</h2>
        <ul>
          <li><b>Safety Guide:</b> Three-phase and mains-powered circuits must be simulated only in this educational environment. Never attempt hazardous live physical wiring without qualified supervision, LOTO isolation, and proper PPE.</li>
          <li><b>Privacy Policy:</b> Guest progress is stored locally in your browser (`deltav_lab_v1`). When Google OAuth is enabled, only your profile ID, email, and lab progress are synchronized.</li>
          <li><b>Terms of Use:</b> Devices model typical datasheet values for learning only — not for real installation design, protection settings, or commissioning.</li>
        </ul>
      </section>
    </div>
  );
}
