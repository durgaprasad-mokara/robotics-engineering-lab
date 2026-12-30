'use client';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  ELECTRONICS_EQUIPMENT_LIBRARY,
  EQUIPMENT_CATEGORIES,
  generateEquipmentPlans,
  type AdvisorPlan,
  type EquipmentCategory,
  type ProjectAdvisorCategory,
} from '@/engine/lab3d/catalog';
import {
  buildSimulatedCloudPayload,
  createInitialFiveTankState,
  stepFiveTankSimulation,
  type RegionalBand,
} from '@/engine/lab3d/waterTank5Sim';
import { download } from '@/platform/download';
import { useApp } from '@/state/store';
import ElectronicLibraryPanel from './ElectronicLibraryPanel';
import type { SceneViewMode } from './lab3d/WaterTank5Scene3D';

const WaterTank5Scene3D = lazy(() => import('./lab3d/WaterTank5Scene3D'));

type Lab3dTab =
  | 'water_tank_5'
  | 'advisor'
  | 'equipment'
  | 'components'
  | 'gateway_cloud'
  | 'workbench';

const ADVISOR_CATEGORIES: ProjectAdvisorCategory[] = [
  'Electronics',
  'Embedded Systems',
  'Robotics',
  'IoT',
  'Industrial IoT',
  'Telemetry',
  'Radar',
  'Automation',
  'Energy Monitoring',
  'Environmental Monitoring',
];

export default function Interactive3DLabView() {
  const { project } = useApp();
  const S = useApp.getState();

  const [tab, setTab] = useState<Lab3dTab>('water_tank_5');

  // 5-Tank Radar + LoRaWAN Simulation state
  const [sim, setSim] = useState(() => createInitialFiveTankState());
  const [selectedTankId, setSelectedTankId] = useState('TANK_01');
  const [viewMode, setViewMode] = useState<SceneViewMode>('dataflow');

  // Equipment Advisor state
  const [advCat, setAdvCat] = useState<ProjectAdvisorCategory>('Industrial IoT');
  const [advReq, setAdvReq] = useState(
    'Monitor 5 water tanks using 5 radar level sensors, transmit via LoRaWAN gateway to cloud dashboard with high/low level alerts.',
  );
  const [plans, setPlans] = useState<AdvisorPlan[]>(() =>
    generateEquipmentPlans(
      'Industrial IoT',
      'Monitor 5 water tanks using 5 radar level sensors, transmit via LoRaWAN gateway to cloud dashboard with high/low level alerts.',
    ),
  );
  const [selectedTierIdx, setSelectedTierIdx] = useState(1); // Intermediate default

  // Equipment Library filter
  const [eqSearch, setEqSearch] = useState('');
  const [eqCat, setEqCat] = useState<EquipmentCategory | 'ALL'>('ALL');

  useEffect(() => {
    if (!sim.running) return;
    const t = setInterval(() => setSim((p) => stepFiveTankSimulation(p)), 1500);
    return () => clearInterval(t);
  }, [sim.running]);

  const selectedTank = sim.tanks.find((t) => t.tankId === selectedTankId) ?? sim.tanks[0]!;
  const cloudPayload = useMemo(() => buildSimulatedCloudPayload(selectedTank), [selectedTank]);

  const activePlan = plans[selectedTierIdx] ?? plans[0]!;
  const filteredEquipment = useMemo(() => {
    const q = eqSearch.trim().toLowerCase();
    return ELECTRONICS_EQUIPMENT_LIBRARY.filter(
      (e) =>
        (eqCat === 'ALL' || e.category === eqCat) &&
        (!q || e.name.toLowerCase().includes(q) || e.model.toLowerCase().includes(q) || e.purpose.toLowerCase().includes(q)),
    );
  }, [eqSearch, eqCat]);

  const toggleItemApproval = (itemId: string) => {
    setPlans((prev) =>
      prev.map((pl, idx) =>
        idx !== selectedTierIdx
          ? pl
          : {
              ...pl,
              items: pl.items.map((it) => (it.id === itemId ? { ...it, approved: !it.approved } : it)),
            },
      ),
    );
  };

  const exportBomCsv = () => {
    const bom = '\uFEFF';
    const header = 'Shop List,Equipment,Model,Qty,Purpose,Approved\n';
    const rows = activePlan.items
      .filter((i) => i.approved)
      .map((i) => `"${i.shopList}","${i.name}","${i.model}",${i.qty},"${i.purpose}",YES`);
    download(`bom_${activePlan.tier.replace(/\s+/g, '_')}.csv`, bom + header + rows.join('\n'));
    S.say('Exported approved BOM CSV.');
  };

  return (
    <div className="mb-shell">
      <header className="mb-top">
        <div>
          <strong>ROBOTICS &amp; IoT LAB · Interactive 3D Engineering Lab</strong>
          <small className="dim">
            3D System Simulation (Level 1 Visual + Level 2 Behavioural) · Equipment Advisor · Hardware &amp; IoT Architecture
          </small>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="mb-badge warn">SIMULATION MODE (Not Physical Hardware)</span>
          <button type="button" onClick={() => S.go('bench')}>Open 3D Circuit Bench ({project.name})</button>
        </div>
      </header>

      <nav className="mb-nav" aria-label="3D Engineering Lab Submodules">
        {(
          [
            ['water_tank_5', '1. 3D 5-Tank Radar & LoRaWAN Demo'],
            ['advisor', '2. Project Equipment Advisor & BOM'],
            ['equipment', '3. Electronics Equipment Library'],
            ['components', '4. Electronic Components Library'],
            ['gateway_cloud', '5. Gateway & Cloud Telemetry'],
            ['workbench', '6. Hardware, Circuits & Firmware Hub'],
          ] as Array<[Lab3dTab, string]>
        ).map(([id, lbl]) => (
          <button key={id} type="button" className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{lbl}</button>
        ))}
      </nav>

      <div className="mb-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* 1. FIVE-POINT RADAR WATER TANK MONITORING */}
        {tab === 'water_tank_5' && (
          <>
            <section className="mb-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                <div>
                  <h2 style={{ margin: 0 }}>Five-Point Radar Water Tank Level Monitoring (RAK LoRaWAN &amp; Cloud)</h2>
                  <small className="dim">
                    Architecture: 5× Radar Level Sensors (RS485 / 4–20 mA) → Dragino RS485-LN / RAK3172 → RAK7268V2 Gateway → ChirpStack → MQTT → Dashboard
                  </small>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={sim.running ? 'dng' : 'pri'}
                    onClick={() => setSim((p) => ({ ...p, running: !p.running }))}
                  >
                    {sim.running ? 'Stop Simulation' : 'Run Simulation'}
                  </button>
                  <button type="button" onClick={() => setSim((p) => stepFiveTankSimulation(p))}>Step</button>
                  <button type="button" onClick={() => setSim(createInitialFiveTankState())}>Reset</button>
                </div>
              </div>

              {/* 6 Selectable 3D Views */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                {(
                  [
                    ['physical', 'Physical Equipment View'],
                    ['wiring', 'Wiring View'],
                    ['network', 'Network Architecture View'],
                    ['dataflow', 'Data Flow View'],
                    ['cloud', 'Cloud Architecture View'],
                    ['dashboard', 'Dashboard View'],
                  ] as Array<[SceneViewMode, string]>
                ).map(([m, lbl]) => (
                  <button key={m} type="button" className={viewMode === m ? 'pri' : ''} onClick={() => setViewMode(m)}>{lbl}</button>
                ))}
              </div>

              <Suspense fallback={<p className="pad dim">Loading 3D Five-Tank Scene…</p>}>
                <WaterTank5Scene3D
                  state={sim}
                  selectedTankId={selectedTankId}
                  viewMode={viewMode}
                  onSelectTank={setSelectedTankId}
                />
              </Suspense>
            </section>

            {/* Interactive Tank Level Controls + Live Dashboard + Simulated Cloud Payload */}
            <div className="mb-grid-2">
              <section className="mb-card">
                <h3 style={{ marginTop: 0 }}>Live 5-Tank Dashboard (Simulated)</h3>
                <div style={{ display: 'grid', gap: 8 }}>
                  {sim.tanks.map((t) => {
                    const alarmHigh = t.levelPercent >= sim.highAlarmPct;
                    const alarmLow = t.levelPercent <= sim.lowAlarmPct;
                    return (
                      <div
                        key={t.tankId}
                        className="mb-subcard"
                        style={{ borderColor: t.tankId === selectedTankId ? 'var(--or)' : 'var(--ln)', cursor: 'pointer' }}
                        onClick={() => setSelectedTankId(t.tankId)}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <strong>{t.label} ({t.tankId})</strong>
                          <span className={`mb-badge ${!t.online ? 'bad' : alarmHigh ? 'bad' : alarmLow ? 'warn' : 'ok'}`}>
                            {!t.online ? 'OFFLINE' : alarmHigh ? 'HIGH ALARM' : alarmLow ? 'LOW ALARM' : 'NORMAL'} · {t.levelPercent}%
                          </span>
                        </div>
                        <small className="dim">Interface: {t.sensorInterface} · DevEUI: {t.devEui} · RSSI {t.rssiDbm} dBm</small>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={t.levelPercent}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setSim((p) => ({
                              ...p,
                              tanks: p.tanks.map((x) => (x.tankId === t.tankId ? { ...x, levelPercent: val, lastUplinkAt: Date.now() } : x)),
                            }));
                          }}
                          aria-label={`${t.label} simulated water level`}
                        />
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="mb-card">
                <h3 style={{ marginTop: 0 }}>Simulated Cloud MQTT Payload ({selectedTank.tankId})</h3>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                  <button
                    type="button"
                    className={sim.gatewayOnline ? 'pri' : 'dng'}
                    onClick={() => setSim((p) => ({ ...p, gatewayOnline: !p.gatewayOnline }))}
                  >
                    Gateway: {sim.gatewayOnline ? 'ONLINE' : 'OFFLINE'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSim((p) => ({
                        ...p,
                        tanks: p.tanks.map((x) => (x.tankId === selectedTank.tankId ? { ...x, online: !x.online } : x)),
                      }))
                    }
                  >
                    Toggle {selectedTank.label} Online
                  </button>
                  <span className="mb-badge">Uplinks: {sim.uplinkCount}</span>
                </div>
                <pre className="ser" style={{ borderRadius: 6 }}>{JSON.stringify(cloudPayload, null, 2)}</pre>
                <div className="note" style={{ marginTop: 10, borderRadius: 6 }}>
                  <strong>Architecture Note:</strong> 4–20 mA and RS485 Modbus radar sensors do not speak LoRaWAN natively; they connect via a compatible LoRaWAN node (e.g. Dragino RS485-LN or RAK3172 + MAX485) to the RAK7268V2 gateway.
                </div>
              </section>
            </div>
          </>
        )}

        {/* 2. PROJECT EQUIPMENT ADVISOR & BOM */}
        {tab === 'advisor' && (
          <section className="mb-card">
            <h2 style={{ margin: '0 0 8px' }}>Project Equipment Advisor &amp; BOM Generator</h2>
            <p className="dim">Describe your engineering requirements to compare Beginner, Intermediate, and Industrial plans. Approve or reject items before exporting your BOM.</p>
            <div style={{ display: 'grid', gap: 10, marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <select value={advCat} onChange={(e) => setAdvCat(e.target.value as ProjectAdvisorCategory)}>
                  {ADVISOR_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <button type="button" className="pri" onClick={() => setPlans(generateEquipmentPlans(advCat, advReq))}>
                  Analyze Requirements &amp; Recommend
                </button>
              </div>
              <textarea rows={2} value={advReq} onChange={(e) => setAdvReq(e.target.value)} />
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              {plans.map((pl, idx) => (
                <button key={pl.tier} type="button" className={selectedTierIdx === idx ? 'pri' : ''} onClick={() => setSelectedTierIdx(idx)}>
                  {pl.tier}
                </button>
              ))}
              <button type="button" onClick={exportBomCsv}>Export Approved BOM (CSV)</button>
            </div>

            <div className="mb-subcard" style={{ marginBottom: 12 }}>
              <strong>{activePlan.tier}</strong> — {activePlan.summary}
              <div><small className="dim">Architecture: {activePlan.architecture}</small></div>
              <div className="note warn" style={{ marginTop: 8 }}>Safety: {activePlan.safetyNotes}</div>
            </div>

            <table className="tb">
              <thead><tr><th>Approve</th><th>Shop List</th><th>Equipment</th><th>Model</th><th>Qty</th><th>Purpose</th></tr></thead>
              <tbody>
                {activePlan.items.map((it) => (
                  <tr key={it.id}>
                    <td><input type="checkbox" checked={it.approved} onChange={() => toggleItemApproval(it.id)} /></td>
                    <td>{it.shopList}</td>
                    <td><strong>{it.name}</strong></td>
                    <td><code>{it.model}</code></td>
                    <td>{it.qty}</td>
                    <td>{it.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* 3. ELECTRONICS EQUIPMENT LIBRARY */}
        {tab === 'equipment' && (
          <section className="mb-card">
            <h2 style={{ margin: '0 0 10px' }}>Electronics &amp; Industrial Equipment Library ({ELECTRONICS_EQUIPMENT_LIBRARY.length})</h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <input type="search" value={eqSearch} onChange={(e) => setEqSearch(e.target.value)} placeholder="Search DMM, Oscilloscope, RAK7268V2, USB-to-RS485…" style={{ flex: '1 1 240px' }} />
              <select value={eqCat} onChange={(e) => setEqCat(e.target.value as any)}>
                <option value="ALL">All 5 Equipment Categories</option>
                {EQUIPMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="dv-lab-grid">
              {filteredEquipment.map((eq) => (
                <div key={eq.id} className="dv-lab-card">
                  <div className="dv-lab-top">
                    <h3>{eq.name}</h3>
                    <span className="mb-badge">{eq.category}</span>
                  </div>
                  <small className="dim">{eq.manufacturer} · {eq.model}</small>
                  <p style={{ fontSize: 13 }}>{eq.purpose}</p>
                  <small className="dim">Specs: {eq.specs}</small>
                  <small className="dim">Interfaces: {eq.interfaces.join(', ')}</small>
                  <div className="note warn" style={{ marginTop: 6, fontSize: 12 }}>Safety: {eq.safetyInfo}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 4. ELECTRONIC COMPONENTS LIBRARY (REUSED) */}
        {tab === 'components' && <ElectronicLibraryPanel />}

        {/* 5. GATEWAY & CLOUD TELEMETRY */}
        {tab === 'gateway_cloud' && (
          <section className="mb-card">
            <h2 style={{ margin: '0 0 8px' }}>Gateway Configuration &amp; Regional LoRaWAN Studio</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, marginBottom: 12 }}>
              <label>
                <small className="dim">Regional Frequency Plan</small>
                <select value={sim.regionalBand} onChange={(e) => setSim((p) => ({ ...p, regionalBand: e.target.value as RegionalBand }))} style={{ width: '100%' }}>
                  <option value="IN865">IN865 (India: 865–867 MHz)</option>
                  <option value="EU868">EU868 (Europe: 863–870 MHz)</option>
                  <option value="US915">US915 (North America: 902–928 MHz)</option>
                  <option value="AS923">AS923 (Asia-Pacific: 920–925 MHz)</option>
                </select>
              </label>
              <label>
                <small className="dim">High-Level Alarm Threshold (%)</small>
                <input type="number" min={50} max={100} value={sim.highAlarmPct} onChange={(e) => setSim((p) => ({ ...p, highAlarmPct: Number(e.target.value) || 85 }))} style={{ width: '100%' }} />
              </label>
              <label>
                <small className="dim">Low-Level Alarm Threshold (%)</small>
                <input type="number" min={0} max={49} value={sim.lowAlarmPct} onChange={(e) => setSim((p) => ({ ...p, lowAlarmPct: Number(e.target.value) || 25 }))} style={{ width: '100%' }} />
              </label>
            </div>
            <div className="note">
              <strong>LoRaWAN Commissioning Checklist:</strong> Attach 865/868/915 MHz antenna before powering RAK7268V2 → Configure regional band → Register each end node DevEUI/AppEUI/AppKey (OTAA) in ChirpStack → Subscribe MQTT topic <code>application/+/device/+/event/up</code>.
            </div>
          </section>
        )}

        {/* 6. HARDWARE, CIRCUITS & FIRMWARE HUB (REUSES EXISTING LABS) */}
        {tab === 'workbench' && (
          <section className="mb-card">
            <h2 style={{ margin: '0 0 8px' }}>Integrated Engineering Workbenches</h2>
            <p className="dim">Launch the dedicated simulation, circuit, firmware, and protocol engines directly:</p>
            <div className="dv-lab-grid">
              <div className="dv-lab-card">
                <h3>🛠️ 3D Hardware &amp; Wiring Bench</h3>
                <p className="dim">Place ESP32, sensors, relays &amp; MAX485, wire pins with voltage validation, and run virtual firmware.</p>
                <button type="button" className="pri" onClick={() => S.go('bench')}>Open 3D Bench →</button>
              </div>
              <div className="dv-lab-card">
                <h3>〰️ SPICE Circuit Solver</h3>
                <p className="dim">Simulate DC/transient circuits (verified against ngspice) for analog &amp; power designs.</p>
                <button type="button" className="pri" onClick={() => S.go('circuits')}>Open Circuit Solver →</button>
              </div>
              <div className="dv-lab-card">
                <h3>⚡ Firmware &amp; Web Serial Studio</h3>
                <p className="dim">Edit ESP32/Arduino/STM32/RPi code in Monaco IDE and connect physical UART-TTL via Web Serial.</p>
                <button type="button" className="pri" onClick={() => S.go('embedded')}>Open Embedded Studio →</button>
              </div>
              <div className="dv-lab-card">
                <h3>📡 Modbus RTU/TCP &amp; RS485 Studio</h3>
                <p className="dim">Communicate with real USB-to-RS485 meters &amp; sensors using ModScan32 and LG+ 5310.</p>
                <button type="button" className="pri" onClick={() => S.go('modbus')}>Open Modbus Studio →</button>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
