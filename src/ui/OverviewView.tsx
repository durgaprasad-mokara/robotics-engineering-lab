'use client';
import { AZ_COURSES } from '@/engine/coursesAZ';
import { PARTS } from '@/engine/parts';
import { PRESETS } from '@/engine/presets';
import { TEMPLATES } from '@/engine/templates';
import { useApp, type View } from '@/state/store';

interface DomainCard {
  id: string;
  title: string;
  items: string[];
  actionLabel: string;
  run: () => void;
}

export default function OverviewView() {
  const { project, bench, projects, progress, status, lang, check } = useApp();
  const S = useApp.getState();

  const totalTopics = AZ_COURSES.reduce((acc, c) => acc + c.modules.reduce((mAcc, m) => mAcc + m.topics.length, 0), 0);
  const doneTopics = Object.values(progress.coursesDone ?? {}).filter(Boolean).length;

  const openCourse = (courseId: string) => {
    const c = AZ_COURSES.find((x) => x.id === courseId);
    const firstTopic = c?.modules[0]?.topics[0];
    if (firstTopic) S.setLastCourseTopic(firstTopic.id);
    S.go('courses');
  };

  const domains: DomainCard[] = [
    {
      id: 'electrical',
      title: 'Electrical Engineering',
      items: ['AC/DC Circuits', 'Motors & Starters', 'Power Systems', 'Protection'],
      actionLabel: 'Open GridLab & Circuits',
      run: () => S.go('deltav'),
    },
    {
      id: 'electronics',
      title: 'Electronics',
      items: ['Basic Components', 'Analog & Op-Amps', 'Digital Logic', 'Power Electronics'],
      actionLabel: 'Open Circuit Solver',
      run: () => S.go('circuits'),
    },
    {
      id: 'embedded',
      title: 'Embedded Systems',
      items: ['ESP32 DevKit V1', 'Arduino Uno', 'Raspberry Pi', 'GPIO & Firmware'],
      actionLabel: 'Open 3D Bench',
      run: () => S.go('bench'),
    },
    {
      id: 'iot',
      title: 'IoT & Industrial IoT',
      items: ['MQTT', 'Modbus RTU', 'RS485', 'LoRaWAN & Gateways'],
      actionLabel: 'Load Modbus / LoRa',
      run: () => S.go('projects'),
    },
    {
      id: 'sensors',
      title: 'Sensors & Instrumentation',
      items: ['Ultrasonic & Radar', 'Vibration & Strain', 'Load Cell', 'Flow & Temperature'],
      actionLabel: 'Browse Sensors',
      run: () => S.go('components', 'hc-sr04'),
    },
    {
      id: 'robotics',
      title: 'Robotics',
      items: ['DC & Servo Motors', 'Motor Drivers', 'Kinematics', 'Autonomous Control'],
      actionLabel: 'Robotics Course',
      run: () => openCourse('c09-robotics-control'),
    },
    {
      id: 'water',
      title: 'Water & Smart Metering',
      items: ['Water Flow Meters', 'Level Monitoring', 'Automatic Pump Control', 'Leakage Detection'],
      actionLabel: 'Open Pump Project',
      run: () => { S.load('tank'); S.go('bench'); },
    },
    {
      id: 'automotive',
      title: 'Automotive & EV',
      items: ['Vehicle Monitoring', 'CAN Bus', 'EV Batteries', 'Motor Control'],
      actionLabel: 'Industrial Comms',
      run: () => openCourse('c05-industrial-comms'),
    },
    {
      id: 'automation',
      title: 'Industrial Automation',
      items: ['PLC & Ladder Logic', 'HMI & SCADA', 'VFD & Contactors', 'Control Panels'],
      actionLabel: 'PLC & SCADA Course',
      run: () => openCourse('c08-plc-hmi-scada'),
    },
  ];

  const go = (v: View, part?: string) => S.go(v, part);

  return (
    <div className="page wb-overview">
      <header className="ph">
        <div>
          <h1>Robotics Engineering Lab — Unified Workspace</h1>
          <p className="dim">
            Active Project: <b>{project.name}</b> ({bench.parts.length} parts, {bench.wires.length} wires) ·{' '}
            Simulator: <b>{status === 'off' ? 'Ready' : status}</b> · Language: <b>{lang.toUpperCase()}</b>
          </p>
        </div>
        <div className="qs">
          <button className="pri" onClick={() => { S.blank(); go('bench'); }}>+ New Project</button>
          <button onClick={() => go('bench')}>Open 3D Bench</button>
        </div>
      </header>

      <section className="dv-stats-bar" aria-label="Workspace summary">
        <div className="dv-stat">
          <b>{projects.length + TEMPLATES.length}</b>
          <span>Projects ({projects.length} saved · {TEMPLATES.length} starter)</span>
        </div>
        <div className="dv-stat">
          <b>{PARTS.length}</b>
          <span>Verified 3D &amp; Electrical Parts</span>
        </div>
        <div className="dv-stat">
          <b>{PRESETS.length}</b>
          <span>SPICE Circuit Presets</span>
        </div>
        <div className="dv-stat">
          <b>{doneTopics} / {totalTopics}</b>
          <span>A–Z Course Topics Completed</span>
        </div>
        <div className="dv-stat">
          <b>{check.findings.length}</b>
          <span>Active Bench Findings</span>
        </div>
      </section>

      <section className="wb-ov-block">
        <h2>Quick Actions</h2>
        <div className="qs">
          <button className="pri" onClick={() => { S.blank(); go('bench'); }}>Create New Project</button>
          <button onClick={() => go('bench')}>Open 3D Workbench</button>
          <button onClick={() => go('components')}>Add Component</button>
          <button onClick={() => go('circuits')}>Build SPICE Circuit</button>
          <button onClick={() => { go('bench'); if (!check.blocked && bench.parts.length && status === 'off') S.run(); }}>Open Simulator</button>
          <button onClick={() => go('courses')}>Browse 12 Courses</button>
          <button onClick={() => go('calculators')}>Engineering Calculators</button>
          <button onClick={() => go('links')}>Documentation &amp; Links</button>
        </div>
      </section>

      <section className="wb-ov-block">
        <h2>Engineering Domains</h2>
        <div className="dv-lab-grid">
          {domains.map((d) => (
            <div key={d.id} className="dv-lab-card">
              <div className="dv-lab-top">
                <h3>{d.title}</h3>
              </div>
              <ul className="wb-domain-list">
                {d.items.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <div className="dv-lab-foot">
                <button className="pri" onClick={d.run}>{d.actionLabel} →</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="wb-ov-block">
        <h2>Starter &amp; Saved Projects</h2>
        <div className="dv-lab-grid">
          {projects.slice(0, 4).map((p) => (
            <div key={p.id} className="dv-lab-card">
              <div className="dv-lab-top">
                <h3>{p.name}</h3>
                <span className="dv-tag open">Saved</span>
              </div>
              <p className="dim" style={{ fontSize: 13 }}>{p.bench.parts.length} parts · {p.bench.wires.length} wires</p>
              <div className="dv-lab-foot">
                <span>{new Date(p.updated).toLocaleDateString()}</span>
                <button className="pri" onClick={() => { S.open(p); go('bench'); }}>Open in Bench</button>
              </div>
            </div>
          ))}
          {TEMPLATES.slice(0, 6).map((tpl) => (
            <div key={tpl.id} className="dv-lab-card">
              <div className="dv-lab-top">
                <h3>{tpl.name}</h3>
                <span className="dv-tag">Starter</span>
              </div>
              <p className="dim" style={{ fontSize: 13 }}>{tpl.problem}</p>
              <div className="dv-lab-foot">
                <span>{tpl.bench.parts.length} parts · {tpl.bench.wires.length} wires</span>
                <button onClick={() => { S.load(tpl.id); go('bench'); }}>Load Project</button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
