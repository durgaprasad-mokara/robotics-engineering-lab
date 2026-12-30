'use client';
import { useState } from 'react';
import { VERIFIED_ENGINEERING_NEWS } from '@/engine/electronicLibrary';
import { tr } from '@/engine/i18n';
import { useDeltaV } from '@/state/deltavStore';
import { useApp } from '@/state/store';

interface UserLink {
  id: string;
  name: string;
  url: string;
}

interface TutorialRow {
  no: string;
  tutorial: string;
  resource: string;
  url: string;
}

const ELECTRICAL_TOP_20: TutorialRow[] = [
  { no: '01', tutorial: 'Basic Electricity', resource: 'All About Circuits – Textbook', url: 'https://www.allaboutcircuits.com/textbook/' },
  { no: '02', tutorial: "Voltage, Current, Resistance and Ohm's Law", resource: 'SparkFun – Electrical Fundamentals', url: 'https://learn.sparkfun.com/tutorials/voltage-current-resistance-and-ohms-law' },
  { no: '03', tutorial: 'AC and DC Electricity', resource: 'All About Circuits – AC/DC', url: 'https://www.allaboutcircuits.com/textbook/' },
  { no: '04', tutorial: 'Series and Parallel Circuits', resource: 'SparkFun – Circuit Basics', url: 'https://www.sparkfun.com/engineering-essentials' },
  { no: '05', tutorial: 'Electrical Power and Energy', resource: 'SparkFun – Electric Power', url: 'https://learn.sparkfun.com/tutorials/electric-power/calculating-power' },
  { no: '06', tutorial: 'Multimeter and Electrical Measurement', resource: 'SparkFun – How to Use a Multimeter', url: 'https://learn.sparkfun.com/tutorials/how-to-use-a-multimeter' },
  { no: '07', tutorial: 'Electronic Components', resource: 'All About Circuits – Video Lectures', url: 'https://www.allaboutcircuits.com/video-lectures/' },
  { no: '08', tutorial: 'Semiconductor Electronics', resource: 'All About Circuits – Semiconductors', url: 'https://www.allaboutcircuits.com/textbook/' },
  { no: '09', tutorial: 'Rectifiers and Power Supplies', resource: 'Electronics Tutorials – Diodes', url: 'https://www.electronics-tutorials.ws/diode/diode_5.html' },
  { no: '10', tutorial: 'Power Electronics', resource: 'All About Circuits – Textbook', url: 'https://www.allaboutcircuits.com/textbook/' },
  { no: '11', tutorial: 'Single-Phase and Three-Phase Systems', resource: 'All About Circuits – AC Theory', url: 'https://www.allaboutcircuits.com/textbook/alternating-current/' },
  { no: '12', tutorial: 'Electrical Machines', resource: 'All About Circuits – AC & Electromechanical', url: 'https://www.allaboutcircuits.com/textbook/alternating-current/' },
  { no: '13', tutorial: 'Motor Control and Star-Delta Starters', resource: 'Eaton – Industrial Motor Control Resources', url: 'https://www.eaton.com/in/en-us.html' },
  { no: '14', tutorial: 'Electrical Protection', resource: 'Electrical Installation Guide', url: 'https://www.electrical-installation.org/enwiki/Main_Page' },
  { no: '15', tutorial: 'Variable Frequency Drives (VFD)', resource: 'Danfoss – Drives and VFD Resources', url: 'https://www.danfoss.com/en/about-danfoss/our-businesses/drives/' },
  { no: '16', tutorial: 'PLC and Industrial Automation', resource: 'Arduino Education', url: 'https://www.arduino.cc/education/' },
  { no: '17', tutorial: 'Oscilloscope and Signal Testing', resource: 'Keysight – Learning Center', url: 'https://www.keysight.com/us/en/learn.html' },
  { no: '18', tutorial: 'Solar and Renewable Energy', resource: 'NREL – Renewable Energy Research', url: 'https://www.nrel.gov/research/' },
  { no: '19', tutorial: 'Electrical Testing and Quality Control', resource: 'All About Circuits – Worksheets', url: 'https://www.allaboutcircuits.com/worksheets/' },
  { no: '20', tutorial: 'Practical Electronics Laboratory', resource: 'SparkFun – Practical Tutorials', url: 'https://learn.sparkfun.com/' },
];

const ROBOTICS_TOP_20: TutorialRow[] = [
  { no: '01', tutorial: 'Introduction to Robotics', resource: 'Arduino Education – Courses', url: 'https://www.arduino.cc/education/courses/' },
  { no: '02', tutorial: 'Arduino for Robotics', resource: 'Robotics Back-End – Arduino Tutorials', url: 'https://roboticsbackend.com/category/arduino/' },
  { no: '03', tutorial: 'ESP32 Robotics', resource: 'Arduino Project Hub', url: 'https://projecthub.arduino.cc/' },
  { no: '04', tutorial: 'Raspberry Pi Robotics', resource: 'Raspberry Pi – Projects', url: 'https://projects.raspberrypi.org/' },
  { no: '05', tutorial: 'DC Motors', resource: 'SparkFun – Motor & Electronics Tutorials', url: 'https://learn.sparkfun.com/' },
  { no: '06', tutorial: 'Servo Motors', resource: 'Arduino – Servo Motor Guide', url: 'https://docs.arduino.cc/learn/electronics/servo-motors/' },
  { no: '07', tutorial: 'Stepper Motors', resource: 'Arduino – Official Documentation', url: 'https://docs.arduino.cc/' },
  { no: '08', tutorial: 'Motor Drivers and H-Bridge', resource: 'SparkFun – Motor Driver Tutorials', url: 'https://learn.sparkfun.com/' },
  { no: '09', tutorial: 'Robotics Sensors', resource: 'Arduino Alvik – Resources', url: 'https://docs.arduino.cc/hardware/alvik/' },
  { no: '10', tutorial: 'Line-Following Robots', resource: 'Arduino – Robotics Projects', url: 'https://projecthub.arduino.cc/sections/robotics-hub' },
  { no: '11', tutorial: 'Obstacle-Avoiding Robots', resource: 'Arduino Project Hub', url: 'https://projecthub.arduino.cc/' },
  { no: '12', tutorial: 'Robotic Arm Design', resource: 'Arduino Engineering Kit', url: 'https://aek.arduino.cc/' },
  { no: '13', tutorial: 'Robot Kinematics', resource: 'Robotics Back-End – Robotics Learning', url: 'https://roboticsbackend.com/' },
  { no: '14', tutorial: 'Robot Operating System (ROS 2)', resource: 'Official ROS 2 Tutorials', url: 'https://docs.ros.org/en/jazzy/Tutorials.html' },
  { no: '15', tutorial: 'Robotics Simulation', resource: 'Gazebo – Getting Started', url: 'https://gazebosim.org/docs/latest/getstarted/' },
  { no: '16', tutorial: 'Mobile Robotics', resource: 'ROS 2 – Tutorials', url: 'https://docs.ros.org/en/jazzy/Tutorials.html' },
  { no: '17', tutorial: 'Control Systems and PID', resource: 'Arduino Engineering Kit – Control Concepts', url: 'https://aek.arduino.cc/' },
  { no: '18', tutorial: 'Computer Vision for Robotics', resource: 'OpenCV – Python Tutorials', url: 'https://docs.opencv.org/4.x/d6/d00/tutorial_py_root.html' },
  { no: '19', tutorial: 'Industrial Robotics', resource: 'Universal Robots Academy', url: 'https://www.universal-robots.com/academy/' },
  { no: '20', tutorial: 'Autonomous Robotics Projects', resource: 'Robotics Back-End – ROS Tutorials', url: 'https://roboticsbackend.com/category/ros/' },
];

const OFFICIAL_LINKS: Array<{ category: string; name: string; url: string; desc: string }> = [
  { category: 'Microcontrollers', name: 'Espressif ESP32 Documentation', url: 'https://docs.espressif.com/projects/esp-idf/en/latest/esp32/', desc: 'Official ESP32 hardware & GPIO reference' },
  { category: 'Microcontrollers', name: 'Arduino Reference', url: 'https://www.arduino.cc/reference/en/', desc: 'Official Arduino C++ language & library docs' },
  { category: 'Sensors & Power', name: 'Texas Instruments LM2596 Datasheet', url: 'https://www.ti.com/product/LM2596', desc: 'Buck converter ratings, efficiency & layout' },
  { category: 'Sensors & Power', name: 'Bosch BME280 Datasheet', url: 'https://www.bosch-sensortec.com/products/environmental-sensors/humidity-sensors-bme280/', desc: 'Temperature, humidity & pressure I2C/SPI sensor' },
  { category: 'IoT & Protocols', name: 'ChirpStack LoRaWAN Docs', url: 'https://www.chirpstack.io/docs/', desc: 'Open-source LoRaWAN Network Server documentation' },
  { category: 'IoT & Protocols', name: 'Modbus Organization Specs', url: 'https://modbus.org/specs.php', desc: 'Official Modbus RTU & TCP protocol specifications' },
];

export default function LinksView() {
  const { lang } = useApp();
  const S = useApp.getState();
  const t = tr(lang);
  const setDvPage = useDeltaV((s) => s.setPage);

  const [custom, setCustom] = useState<UserLink[]>(() => {
    if (typeof localStorage === 'undefined') return [];
    try { return JSON.parse(localStorage.getItem('ev_custom_links') || '[]'); } catch { return []; }
  });
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');

  const saveCustom = (next: UserLink[]) => {
    setCustom(next);
    if (typeof localStorage !== 'undefined') try { localStorage.setItem('ev_custom_links', JSON.stringify(next)); } catch { /* ignore */ }
  };

  const addLink = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = url.trim();
    if (!name.trim() || !/^https?:\/\//i.test(cleanUrl)) {
      S.say('Enter a valid name and https:// URL.');
      return;
    }
    saveCustom([...custom, { id: Math.random().toString(36).slice(2, 9), name: name.trim(), url: cleanUrl }]);
    setName('');
    setUrl('');
  };

  return (
    <div className="page" lang={lang}>
      <header className="ph">
        <div>
          <h1>{t.nav.links}</h1>
          <p className="dim">Quick navigation, Top 20 Electrical &amp; Robotics tutorials, official datasheets, and your saved engineering links.</p>
        </div>
        <button onClick={() => S.go('bench')}>← {t.nav.bench}</button>
      </header>

      <section style={{ marginBottom: 24 }}>
        <h2>1. Engineering Lab Quick Links</h2>
        <div className="dv-hero-actions">
          <button className="pri" onClick={() => S.go('bench')}>{t.nav.bench}</button>
          <button onClick={() => S.go('components')}>{t.nav.components}</button>
          <button onClick={() => S.go('circuits')}>{t.nav.circuits}</button>
          <button onClick={() => S.go('calculators')}>{t.nav.calculators}</button>
          <button onClick={() => S.go('courses')}>{t.nav.courses}</button>
          <button onClick={() => S.go('learning')}>{t.nav.learning}</button>
          <button onClick={() => { setDvPage('home'); S.go('deltav'); }}>{t.nav.deltav}</button>
          <button onClick={() => { setDvPage('iot'); S.go('deltav'); }}>ESP32 Water Pump Project</button>
          <button onClick={() => S.go('projects')}>{t.nav.projects}</button>
          <button onClick={() => S.go('settings')}>{t.nav.settings}</button>
        </div>
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2>Daily Engineering News &amp; Verified Updates</h2>
        <div className="dv-lab-grid">
          {VERIFIED_ENGINEERING_NEWS.map((n) => (
            <div key={n.id} className="dv-lab-card">
              <div className="dv-lab-top">
                <h3>{n.headline}</h3>
                <span className="mb-badge ok">{n.publishedDate}</span>
              </div>
              <small className="dim">{n.category} · Source: <a href={n.sourceUrl} target="_blank" rel="noreferrer">{n.source}</a></small>
              <p style={{ fontSize: 13.5, marginTop: 6 }}>{n.summary}</p>
              <p className="dim" style={{ fontSize: 12.5 }}>{n.technicalExplanation}</p>
              <div className="dv-lab-foot">
                <button className="pri" onClick={() => S.go(n.relatedSection)}>Explore Related Module →</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2>2. Top 20 Electrical Engineering Tutorials</h2>
        <p className="dim">Learning order: Electrical fundamentals → Electronics → Machines → Power systems → Testing</p>
        <table>
          <thead>
            <tr><th>No.</th><th>Tutorial</th><th>Learning Resource</th></tr>
          </thead>
          <tbody>
            {ELECTRICAL_TOP_20.map((r) => (
              <tr key={r.no}>
                <td><b>{r.no}</b></td>
                <td>{r.tutorial}</td>
                <td><a href={r.url} target="_blank" rel="noopener noreferrer" style={{ color: '#60a5fa' }}>{r.resource} ↗</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2>3. Top 20 Robotics Tutorials</h2>
        <p className="dim">Learning order: Electronics foundations → Microcontrollers → Motors → Sensors → Robot programming → ROS 2 → Autonomous robotics</p>
        <table>
          <thead>
            <tr><th>No.</th><th>Tutorial</th><th>Learning Resource</th></tr>
          </thead>
          <tbody>
            {ROBOTICS_TOP_20.map((r) => (
              <tr key={r.no}>
                <td><b>{r.no}</b></td>
                <td>{r.tutorial}</td>
                <td><a href={r.url} target="_blank" rel="noopener noreferrer" style={{ color: '#60a5fa' }}>{r.resource} ↗</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2>4. Official Datasheets &amp; Engineering References</h2>
        <div className="dv-lab-grid">
          {OFFICIAL_LINKS.map((l) => (
            <div key={l.url} className="dv-lab-card">
              <div className="dv-lab-top">
                <h3>{l.name}</h3>
                <span className="dv-tag">{l.category}</span>
              </div>
              <p>{l.desc}</p>
              <a href={l.url} target="_blank" rel="noopener noreferrer" style={{ color: '#60a5fa', fontSize: 13 }}>
                Open reference ↗
              </a>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>5. My Saved Links</h2>
        <form onSubmit={addLink} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Link title (e.g. Motor Datasheet)" style={{ flex: '1 1 200px' }} />
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." style={{ flex: '2 1 260px' }} />
          <button className="pri" type="submit">Add Link</button>
        </form>
        {!custom.length ? (
          <p className="dim">No custom links saved yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 8 }}>
            {custom.map((l) => (
              <li key={l.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', border: '1px solid var(--ln)', borderRadius: 6, background: 'var(--p1)' }}>
                <a href={l.url} target="_blank" rel="noopener noreferrer" style={{ color: '#60a5fa' }}>
                  {l.name} ↗
                </a>
                <button onClick={() => saveCustom(custom.filter((x) => x.id !== l.id))}>Remove</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
