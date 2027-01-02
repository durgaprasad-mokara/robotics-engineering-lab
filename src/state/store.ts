import { create } from 'zustand';
import type { AgentHost } from '@/engine/agent';
import { AZ_COURSES } from '@/engine/coursesAZ';
import { generate } from '@/engine/codegen';
import type { Lang } from '@/engine/lessons';
import { defaultProps, PART } from '@/engine/parts';
import { Sketch, SketchError } from '@/engine/sketch';
import { EMPTY, TEMPLATES } from '@/engine/templates';
import { DASHBOARD_SECTIONS, type DashboardSectionId } from '@/engine/topicAssistant';
import { DEFAULT_ENV, type Bench, type Env, type PinRef } from '@/engine/types';
import { validate, type Validation } from '@/engine/validate';
import { World } from '@/engine/world';
import type { Msg } from '@/platform/ai';
import { draft, openStore, type Store } from '@/platform/storage';

export type View = 'overview' | 'bench' | 'components' | 'circuits' | 'calculators' | 'academy' | 'course' | 'courses' | 'learning' | 'videoacademy' | 'deltav' | 'links' | 'projects' | 'blueprint' | 'settings' | 'robotics' | 'embedded' | 'modbus' | 'converter' | 'hexanalyzer' | 'workspace' | 'lab3d';
export interface AppSettings {
  showAcademy: boolean;
  showCourse30: boolean;
  showCourses12: boolean;
  showLearning: boolean;
  showDeltaV: boolean;
  showLinks: boolean;
  showBlueprint: boolean;
  showCalculators: boolean;
  showCircuits: boolean;
  showPlc: boolean;
  showAutomotive: boolean;
  showRobotics: boolean;
  showComms: boolean;
  showIot: boolean;
  showEmbedded: boolean;
  showModbus: boolean;
  showConverter: boolean;
  showHexAnalyzer: boolean;
  autoRunSim: boolean;
}
export const DEFAULT_SETTINGS: AppSettings = {
  showAcademy: false,
  showCourse30: false,
  showCourses12: true,
  showLearning: true,
  showDeltaV: true,
  showLinks: true,
  showBlueprint: true,
  showCalculators: false,
  showCircuits: false,
  showPlc: false,
  showAutomotive: false,
  showRobotics: true,
  showComms: false,
  showIot: false,
  showEmbedded: true,
  showModbus: true,
  showConverter: true,
  showHexAnalyzer: true,
  autoRunSim: true,
};
export interface Version { at: number; code: string; note: string }
export interface Project { id: string; name: string; bench: Bench; code: string; edited: boolean; template?: string; versions: Version[]; updated: number }
export interface Progress { done: Record<number, number>; quiz: Record<number, number>; courseDays?: Record<number, number>; courseTopics?: Record<string, boolean>; coursesDone?: Record<string, boolean>; coursesQuiz?: Record<string, number>; lastCourseTopic?: string; roboticsDone?: Record<string, boolean>; roboticsQuiz?: Record<string, number>; lastRoboticsLesson?: string; embeddedDone?: Record<string, boolean>; embeddedQuiz?: Record<string, number>; lastEmbeddedLesson?: string; modbusDone?: Record<string, boolean>; modbusQuiz?: Record<string, number>; lastModbusLesson?: string }
export interface Live { leds: Record<string, number>; relays: Record<string, boolean>; servo: Record<string, number>; oled: string[]; board: boolean; packets: number; time: number }
const DARK: Live = { leds: {}, relays: {}, servo: {}, oled: [], board: false, packets: 0, time: 0 };

interface State {
  view: View; activeSection: DashboardSectionId; partId: string; lang: Lang;
  bench: Bench; check: Validation; past: Bench[]; future: Bench[]; sel: string[]; selWire: string | null; from: PinRef | null;
  project: { id: string; name: string; template?: string; versions: Version[] }; code: string; edited: boolean; dirty: boolean;
  projects: Project[]; progress: Progress; settings: AppSettings; storage: 'loading' | Store['kind'] | 'error';
  env: Env; status: 'off' | 'running' | 'paused'; live: Live; serial: string; events: string[]; error: { msg: string; line: number } | null;
  chat: Msg[]; toast: string;
  go(v: View, part?: string): void; goSection(id: DashboardSectionId): void; set(p: Partial<State>): void; say(m: string): void; updateSettings(p: Partial<AppSettings>): void;
  commit(b: Bench): void; preview(b: Bench): void; undo(): void; redo(): void;
  add(partId: string): void; remove(): void; duplicate(): void; rotate(): void; align(a: 'x' | 'z'): void; nudge(dx: number, dz: number): void; prop(uid: string, k: string, v: number): void;
  pin(r: PinRef): void; connect(a: PinRef, b: PinRef): void; cut(id: string): void;
  load(id: string): void; blank(): void; open(p: Project): void; save(): Promise<void>; removeProject(id: string): Promise<void>; saveVersion(note: string): void;
  edit(code: string): void; regenerate(): void; run(): void; pause(): void; stop(): void; send(t: string): void;
  complete(day: number, on: boolean): void; quiz(day: number, score: number): void;
  toggleCourseTopic(day: number, topic: string): void; completeCourseDay(day: number, on: boolean): void;
  toggleMultilingualTopic(topicId: string): void; recordMultilingualQuiz(topicId: string, score: number): void; setLastCourseTopic(topicId: string): void;
  toggleRoboticsLesson(lessonId: string): void; recordRoboticsQuiz(lessonId: string, score: number): void; setLastRoboticsLesson(lessonId: string): void;
  toggleEmbeddedLesson(lessonId: string): void; recordEmbeddedQuiz(lessonId: string, score: number): void; setLastEmbeddedLesson(lessonId: string): void;
  toggleModbusLesson(lessonId: string): void; recordModbusQuiz(lessonId: string, score: number): void; setLastModbusLesson(lessonId: string): void;
}

const uid = () => Math.random().toString(36).slice(2, 9);
let store: Store | null = null;
let sketch: Sketch | null = null;
let world: World | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
let toastT: ReturnType<typeof setTimeout> | undefined;
let checkRef: { b: Bench; v: Validation } | null = null;
const check = (b: Bench) => { if (checkRef?.b !== b) checkRef = { b, v: validate(b) }; return checkRef.v; };

export const useApp = create<State>()((set, get) => {
  const apply = (bench: Bench, extra: Partial<State> = {}) => {
    const s = get();
    const code = s.edited ? s.code : generate(bench).code;
    if (s.status !== 'off') get().stop();
    set({ bench, check: check(bench), code, dirty: true, ...extra });
  };
  const replace = (bench: Bench, project: State['project'], code?: string, edited = false) => {
    get().stop();
    set({ bench, check: check(bench), past: [], future: [], sel: [], selWire: null, from: null, project, code: code ?? generate(bench).code, edited, dirty: false, serial: '', events: [], error: null, env: { ...DEFAULT_ENV } });
  };
  const snap = () => { if (world && sketch) set({ live: { leds: world.ledCurrents(), relays: world.relays(), servo: { ...world.servo }, oled: world.oled, board: world.boardLed(), packets: world.packets.length, time: sketch.time }, serial: world.serial, events: world.events }); };
  const start = structuredClone(TEMPLATES.find((t) => t.id === 'tank')!);
  return {
    view: 'bench', activeSection: 'bench', partId: 'esp32-devkit-v1', lang: 'en',
    bench: start.bench, check: check(start.bench), past: [], future: [], sel: [], selWire: null, from: null,
    project: { id: uid(), name: start.name, template: start.id, versions: [] }, code: generate(start.bench).code, edited: false, dirty: false,
    projects: [], progress: { done: {}, quiz: {} }, settings: DEFAULT_SETTINGS, storage: 'loading',
    env: { ...DEFAULT_ENV }, status: 'off', live: DARK, serial: '', events: [], error: null, chat: [], toast: '',

    set: (p) => { set(p); if (p.env && world) { world.env = p.env; snap(); } if (p.lang) draft.set('lang', p.lang); },
    updateSettings(patch) {
      const next = { ...get().settings, ...patch };
      set({ settings: next });
      draft.set('settings', next);
    },
    say(m) { set({ toast: m }); clearTimeout(toastT); toastT = setTimeout(() => set({ toast: '' }), 3500); },
    go(view, part) { set({ view, activeSection: view as DashboardSectionId, ...(part ? { partId: part } : {}) }); if (typeof location !== 'undefined' && location.hash !== '#' + view) try { history.replaceState(null, '', '#' + view); } catch { /* hash is only a convenience */ } },
    goSection(id) {
      const meta = DASHBOARD_SECTIONS.find((s) => s.id === id) ?? DASHBOARD_SECTIONS[0]!;
      if (meta.templateId) get().load(meta.templateId);
      if (meta.courseId && meta.view === 'courses') {
        const c = AZ_COURSES.find((x) => x.id === meta.courseId);
        const firstTopic = c?.modules[0]?.topics[0];
        if (firstTopic) get().setLastCourseTopic(firstTopic.id);
      }
      set({
        activeSection: id,
        view: meta.view,
        ...(meta.partId ? { partId: meta.partId } : {}),
      });
      if (typeof location !== 'undefined' && location.hash !== '#' + meta.view) {
        try { history.replaceState(null, '', '#' + meta.view); } catch { /* hash is only a convenience */ }
      }
    },

    commit(b) { apply(b, { past: [...get().past.slice(-79), get().bench], future: [] }); },
    preview(b) { set({ bench: b }); },
    undo() { const { past, bench, future } = get(), p = past.at(-1); if (p) apply(p, { past: past.slice(0, -1), future: [bench, ...future], sel: [], selWire: null, from: null }); },
    redo() { const { past, bench, future } = get(), n = future[0]; if (n) apply(n, { past: [...past, bench], future: future.slice(1), sel: [], selWire: null, from: null }); },
    add(partId) {
      const { bench } = get(), d = PART[partId]!;
      // First free spot on a coarse grid around the middle of the bench.
      const hit = (x: number, z: number) => bench.parts.some((p) => { const o = PART[p.partId]!; return Math.abs(p.x - x) < (o.dims[0] + d.dims[0]) / 2 + 6 && Math.abs(p.z - z) < (o.dims[1] + d.dims[1]) / 2 + 6; });
      let x = 0, z = 0;
      search: for (let r = 0; r < 14; r++) for (let i = -r; i <= r; i++) for (const [a, c] of [[r, i], [-r, i], [i, r], [i, -r]] as const) if (!hit(a * 16, c * 14)) { x = a * 16; z = c * 14; break search; }
      const u = uid();
      get().commit({ ...bench, parts: [...bench.parts, { uid: u, partId, x, z, rot: 0, props: defaultProps(partId) }] });
      set({ sel: [u], partId });
    },
    remove() {
      const { sel, selWire, bench } = get();
      if (selWire) { get().cut(selWire); return; }
      if (!sel.length) return;
      get().commit({ parts: bench.parts.filter((p) => !sel.includes(p.uid)), wires: bench.wires.filter((w) => !sel.includes(w.a.uid) && !sel.includes(w.b.uid)) });
      set({ sel: [] });
    },
    duplicate() {
      const { sel, bench } = get();
      if (!sel.length) return;
      const map = new Map(sel.map((s) => [s, uid()]));
      const parts = bench.parts.filter((p) => map.has(p.uid)).map((p) => ({ ...p, uid: map.get(p.uid)!, x: p.x + 18, z: p.z + 18, props: { ...p.props } }));
      const wires = bench.wires.filter((w) => map.has(w.a.uid) && map.has(w.b.uid)).map((w) => ({ id: uid(), a: { ...w.a, uid: map.get(w.a.uid)! }, b: { ...w.b, uid: map.get(w.b.uid)! } }));
      get().commit({ parts: [...bench.parts, ...parts], wires: [...bench.wires, ...wires] });
      set({ sel: [...map.values()] });
    },
    rotate() { const { sel, bench } = get(); if (sel.length) get().commit({ ...bench, parts: bench.parts.map((p) => (sel.includes(p.uid) ? { ...p, rot: (p.rot + 90) % 360 } : p)) }); },
    align(a) { const { sel, bench } = get(); if (sel.length < 2) return; const v = bench.parts.find((p) => p.uid === sel[0])![a]; get().commit({ ...bench, parts: bench.parts.map((p) => (sel.includes(p.uid) ? { ...p, [a]: v } : p)) }); },
    nudge(dx, dz) { const { sel, bench } = get(); if (sel.length) get().commit({ ...bench, parts: bench.parts.map((p) => (sel.includes(p.uid) ? { ...p, x: p.x + dx, z: p.z + dz } : p)) }); },
    prop(u, k, v) { const { bench } = get(); get().commit({ ...bench, parts: bench.parts.map((p) => (p.uid === u ? { ...p, props: { ...p.props, [k]: v } } : p)) }); },
    pin(r) {
      const { from } = get();
      if (!from) { set({ from: r, selWire: null }); return; }
      if (from.uid === r.uid && from.pin === r.pin) { set({ from: null }); return; }
      get().connect(from, r);
    },
    connect(a, b) {
      const { bench } = get();
      const same = (p: PinRef, q: PinRef) => p.uid === q.uid && p.pin === q.pin;
      if (same(a, b)) return;
      if (bench.wires.some((w) => (same(w.a, a) && same(w.b, b)) || (same(w.a, b) && same(w.b, a)))) { set({ from: null }); get().say('Those pins are already connected.'); return; }
      const before = new Set(get().check.findings.map((f) => f.title));
      get().commit({ ...bench, wires: [...bench.wires, { id: uid(), a, b }] });
      set({ from: null });
      const bad = get().check.findings.find((f) => f.severity === 'danger' && !before.has(f.title));
      if (bad) get().say(`Danger: ${bad.title}. ${bad.fix}`);
    },
    cut(id) { const { bench } = get(); get().commit({ ...bench, wires: bench.wires.filter((w) => w.id !== id) }); set({ selWire: null }); },

    load(id) { const t = TEMPLATES.find((x) => x.id === id)!; replace(structuredClone(t.bench), { id: uid(), name: t.name, template: t.id, versions: [] }); get().go('bench'); },
    blank() { replace(structuredClone(EMPTY), { id: uid(), name: 'New project', versions: [] }); get().go('bench'); },
    open(p) { replace(structuredClone(p.bench), { id: p.id, name: p.name, template: p.template, versions: p.versions }, p.code, p.edited); get().go('bench'); },
    async save() {
      const s = get();
      if (!store) { s.say('Storage is still loading. Try again in a moment.'); return; }
      const p: Project = { ...s.project, bench: s.bench, code: s.code, edited: s.edited, updated: Date.now() };
      try { await store.put('project-' + p.id, p); set({ projects: [p, ...get().projects.filter((x) => x.id !== p.id)], dirty: get().bench !== s.bench || get().code !== s.code }); s.say('Project saved.'); } catch { s.say('The project was not saved. Check your connection and try again.'); }
    },
    async removeProject(id) { try { await store?.del('project-' + id); set({ projects: get().projects.filter((p) => p.id !== id) }); } catch { get().say('The project was not deleted. Try again.'); } },
    saveVersion(note) { const s = get(); set({ project: { ...s.project, versions: [{ at: Date.now(), code: s.code, note }, ...s.project.versions].slice(0, 20) }, dirty: true }); s.say('Version kept. Save the project to store it.'); },

    edit(code) { if (code !== get().code) set({ code, edited: true, dirty: true, error: null }); },
    regenerate() { get().stop(); set({ code: generate(get().bench).code, edited: false, dirty: true, error: null }); },
    run() {
      const s = get();
      if (s.status === 'paused' && sketch) { set({ status: 'running' }); return; }
      if (s.check.blocked) { set({ error: { msg: 'Power stays off: the wiring check found something dangerous. Fix it first.', line: 0 } }); return; }
      get().stop();
      world = new World(s.check, s.env);
      try { sketch = new Sketch(s.code, world); } catch (e) { const x = e as SketchError; set({ error: { msg: x.message, line: x.line ?? 0 } }); return; }
      set({ status: 'running', error: null, serial: '', events: [] });
      let last = performance.now(), shown = 0;
      timer = setInterval(() => {
        const now = performance.now(), dt = Math.min(60, now - last); last = now;
        if (get().status !== 'running' || !sketch) return;
        try { sketch.advance(dt); } catch (e) { const x = e as SketchError; snap(); clearInterval(timer); sketch = null; set({ status: 'off', error: { msg: x.message, line: x.line ?? 0 } }); return; }
        if (now - shown > 90) { shown = now; snap(); }
      }, 25);
    },
    pause() { if (get().status === 'running') set({ status: 'paused' }); },
    stop() { clearInterval(timer); sketch = null; world = null; if (get().status !== 'off' || get().live !== DARK) set({ status: 'off', live: DARK }); },
    send(t) { if (world) for (const c of t + '\n') world.serialIn.push(c.charCodeAt(0) & 255); },

    complete(day, on) { const p = structuredClone(get().progress); if (on) p.done[day] = Date.now(); else delete p.done[day]; set({ progress: p }); void store?.put('progress', p).catch(() => get().say('Progress was not saved. Try again.')); },
    quiz(day, score) { const p = structuredClone(get().progress); p.quiz[day] = Math.max(score, p.quiz[day] ?? 0); set({ progress: p }); void store?.put('progress', p).catch(() => get().say('The quiz score was not saved.')); },
    toggleCourseTopic(day, topic) {
      const p = structuredClone(get().progress);
      const topics = { ...(p.courseTopics ?? {}) };
      const k = `${day}:${topic}`;
      if (topics[k]) delete topics[k]; else topics[k] = true;
      p.courseTopics = topics;
      set({ progress: p });
      void store?.put('progress', p).catch(() => get().say('Course progress was not saved.'));
    },
    completeCourseDay(day, on) {
      const p = structuredClone(get().progress);
      const days = { ...(p.courseDays ?? {}) };
      if (on) days[day] = Date.now(); else delete days[day];
      p.courseDays = days;
      set({ progress: p });
      void store?.put('progress', p).catch(() => get().say('Course progress was not saved.'));
    },
    toggleMultilingualTopic(topicId) {
      const p = structuredClone(get().progress);
      const map = { ...(p.coursesDone ?? {}) };
      if (map[topicId]) delete map[topicId]; else map[topicId] = true;
      p.coursesDone = map;
      p.lastCourseTopic = topicId;
      set({ progress: p });
      void store?.put('progress', p).catch(() => get().say('Course progress was not saved.'));
    },
    recordMultilingualQuiz(topicId, score) {
      const p = structuredClone(get().progress);
      const q = { ...(p.coursesQuiz ?? {}) };
      q[topicId] = Math.max(score, q[topicId] ?? 0);
      p.coursesQuiz = q;
      set({ progress: p });
      void store?.put('progress', p).catch(() => get().say('Quiz score was not saved.'));
    },
    setLastCourseTopic(topicId) {
      const p = structuredClone(get().progress);
      p.lastCourseTopic = topicId;
      set({ progress: p });
      void store?.put('progress', p).catch(() => {});
    },
    toggleRoboticsLesson(lessonId) {
      const p = structuredClone(get().progress);
      const d = { ...(p.roboticsDone ?? {}) };
      if (d[lessonId]) delete d[lessonId]; else d[lessonId] = true;
      p.roboticsDone = d;
      set({ progress: p });
      void store?.put('progress', p).catch(() => get().say('Progress was not saved.'));
    },
    recordRoboticsQuiz(lessonId, score) {
      const p = structuredClone(get().progress);
      const q = { ...(p.roboticsQuiz ?? {}) };
      q[lessonId] = Math.max(score, q[lessonId] ?? 0);
      p.roboticsQuiz = q;
      set({ progress: p });
      void store?.put('progress', p).catch(() => get().say('Quiz score was not saved.'));
    },
    setLastRoboticsLesson(lessonId) {
      const p = structuredClone(get().progress);
      p.lastRoboticsLesson = lessonId;
      set({ progress: p });
      void store?.put('progress', p).catch(() => {});
    },
    toggleEmbeddedLesson(lessonId) {
      const p = structuredClone(get().progress);
      const d = { ...(p.embeddedDone ?? {}) };
      if (d[lessonId]) delete d[lessonId]; else d[lessonId] = true;
      p.embeddedDone = d;
      set({ progress: p });
      void store?.put('progress', p).catch(() => get().say('Progress was not saved.'));
    },
    recordEmbeddedQuiz(lessonId, score) {
      const p = structuredClone(get().progress);
      const q = { ...(p.embeddedQuiz ?? {}) };
      q[lessonId] = Math.max(score, q[lessonId] ?? 0);
      p.embeddedQuiz = q;
      set({ progress: p });
      void store?.put('progress', p).catch(() => get().say('Quiz score was not saved.'));
    },
    toggleModbusLesson(lessonId) {
      const p = structuredClone(get().progress);
      const d = { ...(p.modbusDone ?? {}) };
      if (d[lessonId]) delete d[lessonId]; else d[lessonId] = true;
      p.modbusDone = d;
      set({ progress: p });
      void store?.put('progress', p).catch(() => get().say('Progress was not saved.'));
    },
    recordModbusQuiz(lessonId, score) {
      const p = structuredClone(get().progress);
      const q = { ...(p.modbusQuiz ?? {}) };
      q[lessonId] = Math.max(score, q[lessonId] ?? 0);
      p.modbusQuiz = q;
      set({ progress: p });
      void store?.put('progress', p).catch(() => get().say('Quiz score was not saved.'));
    },
    setLastModbusLesson(lessonId) {
      const p = structuredClone(get().progress);
      p.lastModbusLesson = lessonId;
      set({ progress: p });
      void store?.put('progress', p).catch(() => {});
    },
    setLastEmbeddedLesson(lessonId) {
      const p = structuredClone(get().progress);
      p.lastEmbeddedLesson = lessonId;
      set({ progress: p });
      void store?.put('progress', p).catch(() => {});
    },
  };
});

/** Runs once in the browser: restores the draft, opens storage and starts autosaving the draft. */
export function boot() {
  const s = useApp.getState();
  const h = typeof location === 'undefined' ? '' : location.hash.slice(1);
  if (['overview', 'bench', 'components', 'circuits', 'calculators', 'academy', 'course', 'courses', 'learning', 'deltav', 'links', 'projects', 'blueprint', 'settings', 'robotics', 'embedded'].includes(h)) useApp.setState({ view: h as View });
  const savedSettings = draft.get<Partial<AppSettings>>('settings');
  if (savedSettings) useApp.setState({ settings: { ...DEFAULT_SETTINGS, ...savedSettings } });
  const lang = draft.get<Lang>('lang');
  if (lang) useApp.setState({ lang });
  const d = draft.get<{ bench: Bench; project: State['project']; code: string; edited: boolean }>('work');
  if (d?.bench?.parts && d.bench.parts.every((p) => PART[p.partId])) useApp.setState({ bench: d.bench, check: check(d.bench), project: d.project, code: d.code, edited: d.edited });
  else s.run();
  let t: ReturnType<typeof setTimeout> | undefined;
  useApp.subscribe((n, o) => { if (n.bench !== o.bench || n.code !== o.code || n.project !== o.project) { clearTimeout(t); t = setTimeout(() => { const q = useApp.getState(); draft.set('work', { bench: q.bench, project: q.project, code: q.code, edited: q.edited }); }, 500); } });
  void openStore().then(async (st) => {
    try {
      const all = await st.load();
      const g = (all.progress ?? {}) as Partial<Progress>;
      useApp.setState({ projects: Object.entries(all).filter(([k]) => k.startsWith('project-')).map(([, v]) => v as Project).sort((a, b) => b.updated - a.updated), progress: { done: g.done ?? {}, quiz: g.quiz ?? {}, courseDays: g.courseDays ?? {}, courseTopics: g.courseTopics ?? {}, coursesDone: g.coursesDone ?? {}, coursesQuiz: g.coursesQuiz ?? {}, lastCourseTopic: g.lastCourseTopic, roboticsDone: g.roboticsDone ?? {}, roboticsQuiz: g.roboticsQuiz ?? {}, lastRoboticsLesson: g.lastRoboticsLesson, embeddedDone: g.embeddedDone ?? {}, embeddedQuiz: g.embeddedQuiz ?? {}, lastEmbeddedLesson: g.lastEmbeddedLesson }, storage: st.kind });
      store = st;
    } catch { useApp.setState({ storage: 'error' }); }
  });
}

/** Adapter exposing store actions to the AI agent tool executor. */
export function createAgentHost(): AgentHost {
  const same = (p: PinRef, q: PinRef) => p.uid === q.uid && p.pin === q.pin;
  return {
    getState() {
      const s = useApp.getState();
      return { bench: s.bench, check: s.check, code: s.code, status: s.status, serial: s.serial, error: s.error };
    },
    commit(bench) { useApp.getState().commit(bench); },
    addPart(partId, props, xOpt, zOpt) {
      const s = useApp.getState();
      const d = PART[partId]!;
      let x = xOpt ?? 0, z = zOpt ?? 0;
      if (xOpt === undefined || zOpt === undefined) {
        const hit = (cx: number, cz: number) => s.bench.parts.some((p) => { const o = PART[p.partId]!; return Math.abs(p.x - cx) < (o.dims[0] + d.dims[0]) / 2 + 6 && Math.abs(p.z - cz) < (o.dims[1] + d.dims[1]) / 2 + 6; });
        search: for (let r = 0; r < 14; r++) for (let i = -r; i <= r; i++) for (const [a, c] of [[r, i], [-r, i], [i, r], [i, -r]] as const) if (!hit(a * 16, c * 14)) { x = a * 16; z = c * 14; break search; }
      }
      const u = uid();
      s.commit({ ...s.bench, parts: [...s.bench.parts, { uid: u, partId, x, z, rot: 0, props: props ?? defaultProps(partId) }] });
      useApp.setState({ sel: [u], partId });
      return u;
    },
    removePart(u) {
      const s = useApp.getState();
      if (!s.bench.parts.some((p) => p.uid === u)) return false;
      s.commit({ parts: s.bench.parts.filter((p) => p.uid !== u), wires: s.bench.wires.filter((w) => w.a.uid !== u && w.b.uid !== u) });
      useApp.setState({ sel: s.sel.filter((x) => x !== u) });
      return true;
    },
    connectPins(a, b) {
      if (same(a, b)) return { ok: false, message: 'Cannot connect a pin to itself.' };
      const s = useApp.getState();
      if (s.bench.wires.some((w) => (same(w.a, a) && same(w.b, b)) || (same(w.a, b) && same(w.b, a)))) {
        return { ok: false, message: 'Those pins are already connected.' };
      }
      const wireId = uid();
      s.commit({ ...s.bench, wires: [...s.bench.wires, { id: wireId, a, b }] });
      return { ok: true, wireId, message: 'Connected.' };
    },
    cutWire(wireId) {
      const s = useApp.getState();
      if (!s.bench.wires.some((w) => w.id === wireId)) return false;
      s.cut(wireId);
      return true;
    },
    setProp(u, k, v) {
      const s = useApp.getState();
      if (!s.bench.parts.some((p) => p.uid === u)) return false;
      s.prop(u, k, v);
      return true;
    },
    setFirmware(code, note) {
      const s = useApp.getState();
      s.saveVersion(note);
      s.edit(code);
    },
    regenerateFirmware() {
      const s = useApp.getState();
      s.regenerate();
      return useApp.getState().code;
    },
    controlSim(action, serialInput) {
      const s = useApp.getState();
      if (action === 'run') s.run();
      else if (action === 'pause') s.pause();
      else if (action === 'stop') s.stop();
      else if (action === 'send' && serialInput !== undefined) s.send(serialInput);
    },
    loadTemplate(templateId) {
      const s = useApp.getState();
      if (templateId === 'blank') { s.blank(); return true; }
      if (!TEMPLATES.some((t) => t.id === templateId)) return false;
      s.load(templateId);
      return true;
    },
  };
}
