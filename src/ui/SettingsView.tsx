'use client';
import { useState } from 'react';
import { tr } from '@/engine/i18n';
import { LANGS } from '@/engine/lessons';
import { download } from '@/platform/download';
import { useDeltaV } from '@/state/deltavStore';
import { DEFAULT_SETTINGS, useApp } from '@/state/store';
import { Tabs } from './bits';

export default function SettingsView() {
  const { lang, settings, progress, project, bench, code } = useApp();
  const S = useApp.getState();
  const t = tr(lang);
  const dvReset = useDeltaV((s) => s.resetProgress);
  const [confirmReset, setConfirmReset] = useState(false);

  const exportBackup = () => {
    const payload = JSON.stringify({ exportedAt: new Date().toISOString(), lang, settings, progress, project, bench, code }, null, 2);
    download('engineeringverse-backup.json', payload);
    S.say('Backup exported.');
  };

  return (
    <div className="page" lang={lang}>
      <header className="ph">
        <div>
          <h1>{t.nav.settings}</h1>
          <p className="dim">Manage language, navigation sections, simulation preferences, and data backup.</p>
        </div>
        <button onClick={() => S.go('bench')}>← {t.nav.bench}</button>
      </header>

      <section style={{ marginBottom: 20 }}>
        <h2>1. Language (English / తెలుగు / हिन्दी)</h2>
        <Tabs
          label="Application Language"
          items={LANGS.map((l) => [l.id, l.name])}
          value={lang}
          on={(l) => S.set({ lang: l })}
        />
      </section>

      <section style={{ marginBottom: 20 }}>
        <h2>2. Navigation Sections</h2>
        <p className="dim">Choose which sections appear in the main top bar.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showCourses12} onChange={(e) => S.updateSettings({ showCourses12: e.target.checked })} />
            <span>{t.nav.courses}</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showLearning} onChange={(e) => S.updateSettings({ showLearning: e.target.checked })} />
            <span>{t.nav.learning}</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showDeltaV} onChange={(e) => S.updateSettings({ showDeltaV: e.target.checked })} />
            <span>{t.nav.deltav}</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showLinks} onChange={(e) => S.updateSettings({ showLinks: e.target.checked })} />
            <span>{t.nav.links}</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showAcademy} onChange={(e) => S.updateSettings({ showAcademy: e.target.checked })} />
            <span>{t.nav.academy}</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showCalculators} onChange={(e) => S.updateSettings({ showCalculators: e.target.checked })} />
            <span>{t.nav.calculators}</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showCircuits} onChange={(e) => S.updateSettings({ showCircuits: e.target.checked })} />
            <span>{t.nav.circuits}</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showPlc} onChange={(e) => S.updateSettings({ showPlc: e.target.checked })} />
            <span>PLC / HMI / SCADA</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showAutomotive} onChange={(e) => S.updateSettings({ showAutomotive: e.target.checked })} />
            <span>Automotive &amp; EV</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showRobotics} onChange={(e) => S.updateSettings({ showRobotics: e.target.checked })} />
            <span>Robotics</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showComms} onChange={(e) => S.updateSettings({ showComms: e.target.checked })} />
            <span>Industrial Communication</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showIot} onChange={(e) => S.updateSettings({ showIot: e.target.checked })} />
            <span>IoT &amp; IIoT</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showEmbedded} onChange={(e) => S.updateSettings({ showEmbedded: e.target.checked })} />
            <span>Embedded Systems</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showModbus} onChange={(e) => S.updateSettings({ showModbus: e.target.checked })} />
            <span>Modbus Engineering Studio</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showConverter} onChange={(e) => S.updateSettings({ showConverter: e.target.checked })} />
            <span>Data Converter &amp; Checksum Analyzer</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showHexAnalyzer} onChange={(e) => S.updateSettings({ showHexAnalyzer: e.target.checked })} />
            <span>Industrial Hex Analyzer</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showCourse30} onChange={(e) => S.updateSettings({ showCourse30: e.target.checked })} />
            <span>{t.nav.course}</span>
          </label>
          <label className="ck" style={{ padding: 10, border: '1px solid var(--ln)', borderRadius: 6 }}>
            <input type="checkbox" checked={settings.showBlueprint} onChange={(e) => S.updateSettings({ showBlueprint: e.target.checked })} />
            <span>{t.nav.blueprint}</span>
          </label>
        </div>
      </section>

      <section style={{ marginBottom: 20 }}>
        <h2>3. Simulation &amp; Workspace Operations</h2>
        <label className="ck" style={{ marginBottom: 12 }}>
          <input type="checkbox" checked={settings.autoRunSim} onChange={(e) => S.updateSettings({ autoRunSim: e.target.checked })} />
          <span>Auto-run starter simulation on startup</span>
        </label>
        <div className="dv-hero-actions">
          <button className="pri" onClick={() => void S.save()}>{t.saveChanges}</button>
          <button onClick={exportBackup}>Export Backup (.json)</button>
          <button onClick={() => { S.updateSettings(DEFAULT_SETTINGS); S.say('Default settings restored.'); }}>
            Restore Default Settings
          </button>
        </div>
      </section>

      <section>
        <h2>4. Reset Progress</h2>
        {!confirmReset ? (
          <button onClick={() => setConfirmReset(true)}>Reset All Learning Progress</button>
        ) : (
          <div className="dv-confirm">
            <span>Are you sure? This clears GridLab points/missions and course progress.</span>
            <button
              className="pri"
              onClick={() => {
                dvReset();
                useApp.setState({ progress: { done: {}, quiz: {}, courseDays: {}, courseTopics: {}, coursesDone: {}, coursesQuiz: {} } });
                setConfirmReset(false);
                S.say('All learning progress has been reset.');
              }}
            >
              Confirm Reset
            </button>
            <button onClick={() => setConfirmReset(false)}>Cancel</button>
          </div>
        )}
      </section>
    </div>
  );
}
