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
  'embedded',
  'modbus',
  'converter',
  'robotics',
  'videoacademy',
];

const PRIMARY_TABLET_IDS: DashboardSectionId[] = [
  'overview',
  'bench',
  'videoacademy',
];

const SECTION_ICONS: Partial<Record<DashboardSectionId, string>> = {
  overview: '🏠',
  bench: '🔧',
  embedded: '⚡',
  modbus: '🔌',
  converter: '🔄',
  robotics: '🤖',
  videoacademy: '🎓',
  workspace: '📋',
  lab3d: '🧊',
  hexanalyzer: '🔍',
  electrical: '⚡',
  electronics: '💡',
  components: '🧩',
  esp32: '📡',
  sensors: '🌡️',
  water: '💧',
  iot: '🌐',
  comms: '📶',
  plc: '🎛️',
  circuits: '📐',
  calculators: '🧮',
  automotive: '🚗',
  projects: '🚀',
  courses: '📚',
  learning: '📖',
  links: '📄',
  settings: '⚙️',
};

const MORE_CATEGORY_GROUPS: Array<{ title: string; ids: DashboardSectionId[] }> = [
  { title: 'Engineering Tools', ids: ['workspace', 'lab3d', 'hexanalyzer', 'circuits', 'calculators'] },
  { title: 'Electronics', ids: ['electrical', 'electronics', 'components', 'esp32'] },
  { title: 'Industrial IoT', ids: ['sensors', 'water', 'iot', 'comms', 'plc', 'automotive'] },
  { title: 'Resources', ids: ['projects', 'courses', 'learning', 'links'] },
  { title: 'System', ids: ['settings'] },
];

const shortLabel = (sec: DashboardSectionMeta, lang: Lang): string => {
  if (lang === 'en') {
    if (sec.id === 'robotics') return 'Robotics';
    if (sec.id === 'embedded') return 'Embedded';
    if (sec.id === 'modbus') return 'Modbus';
    if (sec.id === 'converter') return 'Converter';
    if (sec.id === 'videoacademy') return 'Learning Academy';
  }
  return sec.label[lang];
};

export default function TopNavbar() {
  const { view, activeSection, project, projects, dirty, lang, settings } = useApp();
  const S = useApp.getState();
  const t = tr(lang);

  const [gq, setGq] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [forceCompact, setForceCompact] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const desktopMoreRef = useRef<HTMLDivElement>(null);
  const tabletMoreRef = useRef<HTMLDivElement>(null);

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

  // Automatically switch to compact mode if viewport width cannot fit full horizontal nav cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const checkFit = () => {
      const w = window.innerWidth;
      if (w < 1024) {
        setForceCompact(false);
        return;
      }
      const el = headerRef.current;
      if (!el) return;
      setForceCompact(w < 1180 || el.scrollWidth > el.clientWidth + 4);
    };
    checkFit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(checkFit) : null;
    if (ro && headerRef.current) ro.observe(headerRef.current);
    window.addEventListener('resize', checkFit);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', checkFit);
    };
  }, []);

  // Close More dropdown on outside click or Escape
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktop = desktopMoreRef.current?.contains(target);
      const inTablet = tabletMoreRef.current?.contains(target);
      if (!inDesktop && !inTablet) setMoreOpen(false);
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

  // Prevent background scrolling when mobile drawer is open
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

  const byId = (ids: DashboardSectionId[]) =>
    ids.map((id) => visibleSections.find((s) => s.id === id)).filter((s): s is DashboardSectionMeta => !!s);

  const desktopPrimary = byId(PRIMARY_DESKTOP_IDS);
  const desktopMore = visibleSections.filter((s) => !PRIMARY_DESKTOP_IDS.includes(s.id));
  const tabletPrimary = byId(PRIMARY_TABLET_IDS);
  const tabletMore = visibleSections.filter((s) => !PRIMARY_TABLET_IDS.includes(s.id));

  return (
    <>
      <header ref={headerRef} className={`tnav${forceCompact ? ' tnav-compact' : ''}`}>
        {/* LEFT: Hamburger (mobile/tablet) + Logo + Title */}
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
            <span className="tnav-brand-text">ROBOTICS &amp; IoT LAB</span>
          </a>
        </div>

        {/* CENTER: Desktop Primary + Categorized More Dropdown */}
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
            <div className="tnav-more" ref={desktopMoreRef}>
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
                  {MORE_CATEGORY_GROUPS.map((grp) => {
                    const items = desktopMore.filter((s) => grp.ids.includes(s.id));
                    if (!items.length) return null;
                    return (
                      <div key={grp.title} className="tnav-dd-group">
                        <div className="tnav-dd-heading">{grp.title}</div>
                        {items.map((sec) => (
                          <button
                            key={sec.id}
                            type="button"
                            role="menuitem"
                            aria-current={isSecActive(sec) ? 'page' : undefined}
                            onClick={() => navigateTo(sec.id)}
                          >
                            <span>{SECTION_ICONS[sec.id] ?? '•'}</span> {shortLabel(sec, lang)}
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </nav>

        {/* CENTER: Tablet Compact Primary + More Dropdown */}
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
            <div className="tnav-more" ref={tabletMoreRef}>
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
                  {MORE_CATEGORY_GROUPS.map((grp) => {
                    const items = tabletMore.filter((s) => grp.ids.includes(s.id));
                    if (!items.length) return null;
                    return (
                      <details key={grp.title} open>
                        <summary className="tnav-dd-heading" style={{ cursor: 'pointer' }}>{grp.title}</summary>
                        {items.map((sec) => (
                          <button
                            key={sec.id}
                            type="button"
                            role="menuitem"
                            aria-current={isSecActive(sec) ? 'page' : undefined}
                            onClick={() => navigateTo(sec.id)}
                          >
                            <span>{SECTION_ICONS[sec.id] ?? '•'}</span> {shortLabel(sec, lang)}
                          </button>
                        ))}
                      </details>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </nav>

        {/* RIGHT: Search, Project Switcher, Language, Settings, Save */}
        <div className="tnav-right">
          <div className="wb-gsearch tnav-gsearch">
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

      {/* MOBILE & COMPACT NAVIGATION DRAWER */}
      {mobileOpen && (
        <div
          className="tnav-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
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

              <div className="tnav-group">
                <div className="tnav-group-title">Main Navigation</div>
                {desktopPrimary.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    aria-current={isSecActive(sec) ? 'page' : undefined}
                    onClick={() => navigateTo(sec.id)}
                  >
                    <span>{SECTION_ICONS[sec.id] ?? '•'}</span> {shortLabel(sec, lang)}
                  </button>
                ))}
              </div>

              {MORE_CATEGORY_GROUPS.map((grp) => {
                const items = desktopMore.filter((s) => grp.ids.includes(s.id));
                if (!items.length) return null;
                return (
                  <details key={grp.title} className="tnav-group" open={grp.title === 'Engineering Tools'}>
                    <summary className="tnav-group-title" style={{ cursor: 'pointer' }}>{grp.title} ({items.length})</summary>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                      {items.map((sec) => (
                        <button
                          key={sec.id}
                          type="button"
                          aria-current={isSecActive(sec) ? 'page' : undefined}
                          onClick={() => navigateTo(sec.id)}
                        >
                          <span>{SECTION_ICONS[sec.id] ?? '•'}</span> {shortLabel(sec, lang)}
                        </button>
                      ))}
                    </div>
                  </details>
                );
              })}

              <div className="tnav-group">
                <div className="tnav-group-title">Language</div>
                <select
                  aria-label="Mobile language"
                  value={lang}
                  onChange={(e) => S.set({ lang: e.target.value as Lang })}
                >
                  {LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
