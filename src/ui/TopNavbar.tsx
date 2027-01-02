'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_ACADEMY_COURSES } from '@/engine/academyTracks';
import { tr } from '@/engine/i18n';
import { type Lang, LANGS } from '@/engine/lessons';
import { PARTS } from '@/engine/parts';
import { TEMPLATES } from '@/engine/templates';
import { DASHBOARD_SECTIONS, type DashboardSectionId, type DashboardSectionMeta } from '@/engine/topicAssistant';
import { useApp } from '@/state/store';

interface SearchResult {
  key: string;
  label: string;
  kind: string;
  run: () => void;
}

const PRIMARY_DESKTOP_IDS: DashboardSectionId[] = [
  'overview',
  'bench',
  'robotics',
  'embedded',
  'modbus',
  'converter',
];

const PRIMARY_TABLET_IDS: DashboardSectionId[] = [
  'overview',
  'bench',
  'modbus',
  'converter',
];

const shortLabel = (sec: DashboardSectionMeta, lang: Lang): string => {
  if (lang === 'en') {
    if (sec.id === 'robotics') return 'Robotics';
    if (sec.id === 'embedded') return 'Embedded';
    if (sec.id === 'modbus') return 'Modbus';
    if (sec.id === 'converter') return 'Converter';
  }
  return sec.label[lang];
};

const GROUP_LABELS: Array<{ title: string; ids: DashboardSectionId[] }> = [
  { title: 'Workspace', ids: ['overview', 'workspace', 'bench', 'projects'] },
  { title: 'Engineering & Labs', ids: ['lab3d', 'robotics', 'embedded', 'modbus', 'converter', 'hexanalyzer', 'electrical', 'electronics', 'components', 'esp32', 'sensors', 'water', 'iot', 'comms', 'automotive', 'plc', 'circuits', 'calculators'] },
  { title: 'Learning & Reference', ids: ['courses', 'learning', 'videoacademy', 'links'] },
  { title: 'System', ids: ['settings'] },
];

export default function TopNavbar() {
  const { view, activeSection, project, projects, dirty, lang, settings } = useApp();
  const S = useApp.getState();
  const t = tr(lang);

  const [gq, setGq] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  const visibleSections = useMemo(
    () =>
      DASHBOARD_SECTIONS.filter((s) => {
        if (s.id === 'courses') return settings.showCourses12;
        if (s.id === 'learning') return settings.showLearning;
        if (s.id === 'links') return settings.showLinks;
        if (s.id === 'calculators') return settings.showCalculators;
        if (s.id === 'circuits') return settings.showCircuits;
        if (s.id === 'plc') return settings.showPlc;
        if (s.id === 'automotive') return settings.showAutomotive;
        if (s.id === 'robotics') return settings.showRobotics;
        if (s.id === 'comms') return settings.showComms;
        if (s.id === 'iot') return settings.showIot;
        if (s.id === 'embedded') return settings.showEmbedded;
        if (s.id === 'modbus') return settings.showModbus;
        if (s.id === 'converter') return settings.showConverter;
        if (s.id === 'hexanalyzer') return settings.showHexAnalyzer;
        return true;
      }),
    [settings],
  );

  const isSecActive = (sec: DashboardSectionMeta) =>
    activeSection === sec.id || (sec.view === view && activeSection === sec.view);

  const navigateTo = (id: DashboardSectionId) => {
    S.goSection(id);
    setMoreOpen(false);
    setMobileOpen(false);
  };

  // Close More dropdown on outside click or Escape
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  // Prevent background scrolling when mobile menu is open
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const searchResults = useMemo<SearchResult[]>(() => {
    const q = gq.trim().toLowerCase();
    if (!q) return [];
    const out: SearchResult[] = [];
    for (const p of PARTS) {
      if (`${p.name} ${p.mpn} ${p.category}`.toLowerCase().includes(q)) {
        out.push({ key: `part-${p.id}`, label: p.name, kind: `Component · ${p.category}`, run: () => { S.go('components', p.id); setGq(''); setMobileOpen(false); } });
      }
      if (out.length >= 6) break;
    }
    for (const tpl of TEMPLATES) {
      if (`${tpl.name} ${tpl.problem}`.toLowerCase().includes(q)) {
        out.push({ key: `tpl-${tpl.id}`, label: tpl.name, kind: 'Starter Project', run: () => { S.load(tpl.id); S.goSection('bench'); setGq(''); setMobileOpen(false); } });
      }
      if (out.length >= 10) break;
    }
    for (const c of ALL_ACADEMY_COURSES) {
      for (const m of c.modules) {
        for (const tp of m.topics) {
          if (tp.title[lang].toLowerCase().includes(q) || tp.title.en.toLowerCase().includes(q)) {
            out.push({ key: `tp-${tp.id}`, label: tp.title[lang], kind: `Course · ${c.title[lang]}`, run: () => { S.setLastCourseTopic(tp.id); S.goSection('courses'); setGq(''); setMobileOpen(false); } });
          }
          if (out.length >= 14) break;
        }
        if (out.length >= 14) break;
      }
      if (out.length >= 14) break;
    }
    return out;
  }, [gq, lang, S]);

  const desktopPrimary = visibleSections.filter((s) => PRIMARY_DESKTOP_IDS.includes(s.id));
  const desktopMore = visibleSections.filter((s) => !PRIMARY_DESKTOP_IDS.includes(s.id));
  const tabletPrimary = visibleSections.filter((s) => PRIMARY_TABLET_IDS.includes(s.id));
  const tabletMore = visibleSections.filter((s) => !PRIMARY_TABLET_IDS.includes(s.id));

  return (
    <>
      <header className="tnav">
        {/* LEFT: Hamburger (mobile) + Logo + Title */}
        <div className="tnav-left">
          <button
            type="button"
            className="tnav-ham"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? '✕' : '☰'}
          </button>
          <a
            className="brand"
            href="#overview"
            onClick={(e) => { e.preventDefault(); navigateTo('overview'); }}
            title="Learn. Understand. Experiment. Build. Innovate."
          >
            <svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true">
              <rect x="7" y="7" width="14" height="14" rx="2" fill="#ff7a3d" />
              <path d="M10 2v5M14 2v5M18 2v5M10 21v5M14 21v5M18 21v5M2 10h5M2 14h5M2 18h5M21 10h5M21 14h5M21 18h5" stroke="#5aa9ff" strokeWidth="1.8" />
            </svg>
            <span className="tnav-brand-full">ROBOTICS &amp; IoT LAB</span>
            <span className="tnav-brand-short">ROBOTICS &amp; IoT LAB</span>
          </a>
        </div>

        {/* CENTER: Desktop Primary + More Dropdown */}
        <nav className="tnav-links tnav-desktop" aria-label="Main navigation">
          {desktopPrimary.map((sec) => (
            <button
              key={sec.id}
              type="button"
              aria-current={isSecActive(sec) ? 'page' : undefined}
              onClick={() => navigateTo(sec.id)}
            >
              {shortLabel(sec, lang)}
            </button>
          ))}
          {desktopMore.length > 0 && (
            <div className="tnav-more" ref={moreRef}>
              <button
                type="button"
                className={desktopMore.some(isSecActive) ? 'active' : ''}
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen((o) => !o)}
              >
                More ▾
              </button>
              {moreOpen && (
                <div className="tnav-dd" role="menu">
                  {desktopMore.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      role="menuitem"
                      aria-current={isSecActive(sec) ? 'page' : undefined}
                      onClick={() => navigateTo(sec.id)}
                    >
                      {shortLabel(sec, lang)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </nav>

        {/* CENTER: Tablet Primary + More Dropdown */}
        <nav className="tnav-links tnav-tablet" aria-label="Tablet navigation">
          {tabletPrimary.map((sec) => (
            <button
              key={sec.id}
              type="button"
              aria-current={isSecActive(sec) ? 'page' : undefined}
              onClick={() => navigateTo(sec.id)}
            >
              {shortLabel(sec, lang)}
            </button>
          ))}
          {tabletMore.length > 0 && (
            <div className="tnav-more">
              <button
                type="button"
                className={tabletMore.some(isSecActive) ? 'active' : ''}
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen((o) => !o)}
              >
                More ▾
              </button>
              {moreOpen && (
                <div className="tnav-dd" role="menu">
                  {tabletMore.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      role="menuitem"
                      aria-current={isSecActive(sec) ? 'page' : undefined}
                      onClick={() => navigateTo(sec.id)}
                    >
                      {shortLabel(sec, lang)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </nav>

        {/* RIGHT: Search, Project Switcher, Language, Settings, Save */}
        <div className="tnav-right">
          <div className="wb-gsearch">
            <input
              type="search"
              aria-label="Global search"
              placeholder="Search…"
              value={gq}
              onChange={(e) => setGq(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape') setGq(''); }}
            />
            {searchResults.length > 0 && (
              <div className="wb-gsearch-dd" role="listbox" aria-label="Search results">
                {searchResults.map((r) => (
                  <button key={r.key} type="button" onClick={r.run}>
                    <span>{r.label}</span>
                    <small>{r.kind}</small>
                  </button>
                ))}
              </div>
            )}
          </div>

          <select
            className="tnav-proj"
            aria-label="Switch project"
            value={project.template ? `tpl:${project.template}` : `cur:${project.id}`}
            onChange={(e) => {
              const v = e.target.value;
              if (v === 'new:blank') { S.blank(); navigateTo('bench'); }
              else if (v.startsWith('tpl:')) { S.load(v.slice(4)); navigateTo('bench'); }
              else if (v.startsWith('saved:')) {
                const p = projects.find((x) => x.id === v.slice(6));
                if (p) { S.open(p); navigateTo('bench'); }
              }
            }}
          >
            <option value={`cur:${project.id}`}>{project.name}</option>
            {projects.length > 0 && (
              <optgroup label="Saved Projects">
                {projects.map((p) => <option key={p.id} value={`saved:${p.id}`}>{p.name}</option>)}
              </optgroup>
            )}
            <optgroup label="Starter Projects">
              {TEMPLATES.map((tpl) => <option key={tpl.id} value={`tpl:${tpl.id}`}>{tpl.name}</option>)}
            </optgroup>
            <option value="new:blank">+ New Blank Project</option>
          </select>

          <select
            className="tnav-lang"
            aria-label="Language"
            value={lang}
            onChange={(e) => S.set({ lang: e.target.value as Lang })}
          >
            {LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>

          <button
            type="button"
            aria-current={view === 'settings' ? 'page' : undefined}
            onClick={() => navigateTo('settings')}
            title={t.nav.settings}
            aria-label={t.nav.settings}
          >
            ⚙
          </button>
          <button
            type="button"
            className={dirty ? 'pri' : ''}
            onClick={() => void S.save()}
          >
            {dirty ? t.saveChanges : t.save}
          </button>
        </div>
      </header>

      {/* MOBILE FULL-HEIGHT NAVIGATION OVERLAY */}
      {mobileOpen && (
        <div className="tnav-overlay" role="dialog" aria-modal="true" aria-label="Mobile Navigation">
          <div className="tnav-overlay-head">
            <strong>ROBOTICS &amp; IoT LAB</strong>
            <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu">✕</button>
          </div>
          <div className="tnav-overlay-body">
            <div className="tnav-mobile-search">
              <input
                type="search"
                aria-label="Search parts, projects, topics"
                placeholder="Search parts, projects, topics…"
                value={gq}
                onChange={(e) => setGq(e.target.value)}
              />
              {searchResults.length > 0 && (
                <div className="tnav-mobile-results">
                  {searchResults.map((r) => (
                    <button key={r.key} type="button" onClick={r.run}>
                      <span>{r.label}</span>
                      <small>{r.kind}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {GROUP_LABELS.map((grp) => {
              const items = visibleSections.filter((s) => grp.ids.includes(s.id));
              if (!items.length) return null;
              return (
                <div key={grp.title} className="tnav-group">
                  <div className="tnav-group-title">{grp.title}</div>
                  {items.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      aria-current={isSecActive(sec) ? 'page' : undefined}
                      onClick={() => navigateTo(sec.id)}
                    >
                      {shortLabel(sec, lang)}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
