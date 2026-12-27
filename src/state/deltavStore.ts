import { create } from 'zustand';
import { DV_COMP_MAP } from '@/engine/deltav/components';
import { BASIC_LAMP_STARTER, DOL_STARTER_CIRCUIT, DV_LABS } from '@/engine/deltav/curriculum';
import { measureMultimeter, simulateCircuit, validateMission } from '@/engine/deltav/sim';
import type {
  DvCircuit,
  DvFaults,
  DvMultimeterReading,
  DvSimState,
  MultimeterMode,
  WireColor,
} from '@/engine/deltav/types';
import type { DvUser } from '@/platform/deltavAuth';

export type DvPage = 'home' | 'missions' | 'workspace' | 'guides' | 'iot';

interface PersistedProgress {
  points: number;
  streak: number;
  lastDate: string;
  completedMissions: string[];
  passedQuizzes: Record<string, number>;
  lastLabId: string;
  lastMissionId: string;
  savedCircuits: Record<string, { name: string; circuit: DvCircuit; updated: number }>;
  user: DvUser | null;
}

const STORAGE_KEY = 'deltav_lab_v1';

const DEFAULT_PROGRESS: PersistedProgress = {
  points: 0,
  streak: 1,
  lastDate: new Date().toISOString().slice(0, 10),
  completedMissions: [],
  passedQuizzes: {},
  lastLabId: 'lab1',
  lastMissionId: 'lab1-m1',
  savedCircuits: {},
  user: null,
};

function loadPersisted(): PersistedProgress {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_PROGRESS };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    return { ...DEFAULT_PROGRESS, ...parsed };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

function savePersisted(p: PersistedProgress) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch { /* ignore quota */ }
}

const uid = () => Math.random().toString(36).slice(2, 9);

interface DvStoreState extends PersistedProgress {
  page: DvPage;
  isFreeLab: boolean;
  activeLabId: string;
  activeMissionId: string;
  circuit: DvCircuit;
  past: DvCircuit[];
  future: DvCircuit[];
  selectedUid: string | null;
  wireColor: WireColor;
  wireFrom: { uid: string; terminal: string } | null;
  zoom: number;
  pan: { x: number; y: number };
  snapToGrid: boolean;
  running: boolean;
  sim: DvSimState;
  faults: DvFaults;
  mmMode: MultimeterMode;
  mmProbeA: string | null;
  mmProbeB: string | null;
  mmReading: DvMultimeterReading;
  notice: string;

  setPage(p: DvPage): void;
  setNotice(msg: string): void;
  openLab(labId: string): void;
  openMission(labId: string, missionId: string): void;
  openFreeLab(labId?: string): void;
  setUser(u: DvUser | null): void;
  resetProgress(): void;

  // Circuit editing
  addComponent(componentId: string, x?: number, y?: number): string;
  moveComponent(uid: string, x: number, y: number): void;
  rotateComponent(uid: string): void;
  duplicateComponent(uid: string): void;
  deleteComponent(uid: string): void;
  selectComponent(uid: string | null): void;
  toggleComponentState(uid: string): void;
  setWireColor(c: WireColor): void;
  clickTerminal(uid: string, terminal: string): void;
  deleteWire(wireId: string): void;
  undo(): void;
  redo(): void;
  setZoom(z: number): void;
  setPan(x: number, y: number): void;
  toggleSnap(): void;
  loadCircuit(c: DvCircuit): void;
  saveCircuitAs(name: string): void;
  clearCircuit(): void;

  // Simulation & Multimeter
  playSim(): void;
  pauseSim(): void;
  stopSim(): void;
  resetSim(): void;
  toggleFault(key: keyof DvFaults): void;
  setMmMode(m: MultimeterMode): void;
  setMmProbe(which: 'A' | 'B', ref: string | null): void;

  // Progression
  checkCurrentMission(): { ok: boolean; reason: string; awarded: number };
  submitQuiz(quizId: string, score: number, passScore: number): { passed: boolean; awarded: number };
}

const initCircuit = structuredClone(BASIC_LAMP_STARTER);
const initSim = simulateCircuit(initCircuit, false, {}, {});
const initMm = measureMultimeter(initCircuit, initSim, 'ACV', null, null);

export const useDeltaV = create<DvStoreState>()((set, get) => {
  const persist = () => {
    const s = get();
    savePersisted({
      points: s.points,
      streak: s.streak,
      lastDate: s.lastDate,
      completedMissions: s.completedMissions,
      passedQuizzes: s.passedQuizzes,
      lastLabId: s.lastLabId,
      lastMissionId: s.lastMissionId,
      savedCircuits: s.savedCircuits,
      user: s.user,
    });
  };

  const recompute = (circuit: DvCircuit, running: boolean, faults: DvFaults, prevCoils: Record<string, boolean> = {}) => {
    const sim = simulateCircuit(circuit, running, prevCoils, faults);
    const s = get();
    const mmReading = measureMultimeter(circuit, sim, s.mmMode, s.mmProbeA, s.mmProbeB);
    return { sim, mmReading };
  };

  const commit = (next: DvCircuit) => {
    const s = get();
    const { sim, mmReading } = recompute(next, s.running, s.faults, s.sim.energizedCoils);
    set({ circuit: next, past: [...s.past.slice(-39), s.circuit], future: [], sim, mmReading });
  };

  const boot = loadPersisted();

  return {
    ...boot,
    page: 'home',
    isFreeLab: false,
    activeLabId: boot.lastLabId || 'lab1',
    activeMissionId: boot.lastMissionId || 'lab1-m1',
    circuit: initCircuit,
    past: [],
    future: [],
    selectedUid: null,
    wireColor: 'R',
    wireFrom: null,
    zoom: 1,
    pan: { x: 0, y: 0 },
    snapToGrid: true,
    running: false,
    sim: initSim,
    faults: {},
    mmMode: 'ACV',
    mmProbeA: null,
    mmProbeB: null,
    mmReading: initMm,
    notice: '',

    setPage: (page) => set({ page }),
    setNotice: (notice) => set({ notice }),

    openLab: (labId) => {
      const s = get();
      const lab = DV_LABS.find((l) => l.id === labId);
      if (!lab) return;
      if (!lab.freeForGuest && !s.user) {
        set({ notice: `Sign in with Google to unlock ${lab.name}, or practice in Motor Control Lab as a Guest.` });
        return;
      }
      set({ activeLabId: labId, lastLabId: labId, page: 'missions', notice: '' });
      persist();
    },

    openMission: (labId, missionId) => {
      const s = get();
      const lab = DV_LABS.find((l) => l.id === labId);
      const mission = lab?.levels.flatMap((lv) => lv.missions).find((m) => m.id === missionId);
      if (!lab || !mission) return;
      const starter = structuredClone(mission.starterCircuit ?? BASIC_LAMP_STARTER);
      const { sim, mmReading } = recompute(starter, false, {}, {});
      set({
        activeLabId: labId,
        activeMissionId: missionId,
        lastLabId: labId,
        lastMissionId: missionId,
        isFreeLab: false,
        page: 'workspace',
        circuit: starter,
        past: [],
        future: [],
        running: false,
        faults: {},
        sim,
        mmReading,
        wireFrom: null,
        notice: '',
      });
      persist();
    },

    openFreeLab: (labId) => {
      const s = get();
      const target = labId ?? s.activeLabId ?? 'lab1';
      const lab = DV_LABS.find((l) => l.id === target);
      if (lab && !lab.freeForGuest && !s.user) {
        set({ notice: `Guest mode includes Motor Control Free Lab. Sign in with Google to open ${lab.name} Free Lab.` });
        return;
      }
      const starter = structuredClone(DOL_STARTER_CIRCUIT);
      const { sim, mmReading } = recompute(starter, false, {}, {});
      set({
        activeLabId: target,
        isFreeLab: true,
        page: 'workspace',
        circuit: starter,
        past: [],
        future: [],
        running: false,
        faults: {},
        sim,
        mmReading,
        wireFrom: null,
        notice: '',
      });
    },

    setUser: (user) => {
      // Preserves existing guest progress and associates it with signed-in user
      set({ user, notice: user ? `Signed in as ${user.name}. All 7 laboratories unlocked!` : 'Switched to Guest Mode.' });
      persist();
    },

    resetProgress: () => {
      const fresh: PersistedProgress = { ...DEFAULT_PROGRESS, user: get().user };
      set({ ...fresh, notice: 'Learning progress has been reset.' });
      savePersisted(fresh);
    },

    addComponent: (componentId, xOpt, yOpt) => {
      const def = DV_COMP_MAP[componentId];
      if (!def) return '';
      const s = get();
      const count = s.circuit.components.filter((c) => c.componentId === componentId).length + 1;
      const snap = (v: number) => (s.snapToGrid ? Math.round(v / 10) * 10 : v);
      const x = snap(xOpt ?? 60 + ((s.circuit.components.length * 40) % 440));
      const y = snap(yOpt ?? 40 + (Math.floor(s.circuit.components.length / 4) * 110) % 260);
      const newUid = uid();
      const next: DvCircuit = {
        ...s.circuit,
        components: [
          ...s.circuit.components,
          {
            uid: newUid,
            componentId,
            tag: `${def.iecCode}${count}`,
            x,
            y,
            rotation: 0,
            state: componentId.startsWith('supply') || componentId === 'mcb' || componentId === 'mccb' || componentId === 'rccb' || componentId === 'rcbo' ? { closed: true } : {},
          },
        ],
      };
      commit(next);
      set({ selectedUid: newUid });
      return newUid;
    },

    moveComponent: (targetUid, x, y) => {
      const s = get();
      const snap = (v: number) => (s.snapToGrid ? Math.round(v / 10) * 10 : v);
      const next: DvCircuit = {
        ...s.circuit,
        components: s.circuit.components.map((c) => (c.uid === targetUid ? { ...c, x: snap(x), y: snap(y) } : c)),
      };
      const { sim, mmReading } = recompute(next, s.running, s.faults, s.sim.energizedCoils);
      set({ circuit: next, sim, mmReading });
    },

    rotateComponent: (targetUid) => {
      const s = get();
      commit({
        ...s.circuit,
        components: s.circuit.components.map((c) => (c.uid === targetUid ? { ...c, rotation: (c.rotation + 90) % 360 } : c)),
      });
    },

    duplicateComponent: (targetUid) => {
      const s = get();
      const orig = s.circuit.components.find((c) => c.uid === targetUid);
      if (!orig) return;
      const def = DV_COMP_MAP[orig.componentId];
      const count = s.circuit.components.filter((c) => c.componentId === orig.componentId).length + 1;
      const copyUid = uid();
      commit({
        ...s.circuit,
        components: [
          ...s.circuit.components,
          { ...orig, uid: copyUid, tag: `${def?.iecCode ?? 'X'}${count}`, x: orig.x + 30, y: orig.y + 30, state: { ...orig.state } },
        ],
      });
      set({ selectedUid: copyUid });
    },

    deleteComponent: (targetUid) => {
      const s = get();
      commit({
        components: s.circuit.components.filter((c) => c.uid !== targetUid),
        wires: s.circuit.wires.filter((w) => w.fromUid !== targetUid && w.toUid !== targetUid),
      });
      if (s.selectedUid === targetUid) set({ selectedUid: null });
    },

    selectComponent: (selectedUid) => set({ selectedUid }),

    toggleComponentState: (targetUid) => {
      const s = get();
      const next: DvCircuit = {
        ...s.circuit,
        components: s.circuit.components.map((c) => {
          if (c.uid !== targetUid) return c;
          if (c.componentId === 'mcb' || c.componentId === 'mccb' || c.componentId === 'rccb' || c.componentId === 'rcbo' || c.componentId === 'float-switch' || c.componentId === 'limit-switch') {
            return { ...c, state: { ...c.state, closed: c.state.closed === false } };
          }
          if (c.componentId === 'selector-switch') {
            return { ...c, state: { ...c.state, position: ((c.state.position ?? 0) + 1) % 3 } };
          }
          if (c.componentId === 'overload-relay') {
            return { ...c, state: { ...c.state, tripped: !c.state.tripped } };
          }
          return { ...c, state: { ...c.state, pressed: !c.state.pressed } };
        }),
      };
      const { sim, mmReading } = recompute(next, s.running, s.faults, s.sim.energizedCoils);
      set({ circuit: next, sim, mmReading });
    },

    setWireColor: (wireColor) => set({ wireColor }),

    clickTerminal: (targetUid, terminal) => {
      const s = get();
      if (!s.wireFrom) {
        set({ wireFrom: { uid: targetUid, terminal } });
        return;
      }
      if (s.wireFrom.uid === targetUid && s.wireFrom.terminal === terminal) {
        set({ wireFrom: null });
        return;
      }
      const dup = s.circuit.wires.some(
        (w) =>
          (w.fromUid === s.wireFrom!.uid && w.fromTerminal === s.wireFrom!.terminal && w.toUid === targetUid && w.toTerminal === terminal) ||
          (w.toUid === s.wireFrom!.uid && w.toTerminal === s.wireFrom!.terminal && w.fromUid === targetUid && w.fromTerminal === terminal),
      );
      if (dup) {
        set({ wireFrom: null, notice: 'Duplicate wire prevented: these terminals are already connected.' });
        return;
      }
      commit({
        ...s.circuit,
        wires: [
          ...s.circuit.wires,
          { id: uid(), fromUid: s.wireFrom.uid, fromTerminal: s.wireFrom.terminal, toUid: targetUid, toTerminal: terminal, color: s.wireColor },
        ],
      });
      set({ wireFrom: null, notice: '' });
    },

    deleteWire: (wireId) => {
      const s = get();
      commit({ ...s.circuit, wires: s.circuit.wires.filter((w) => w.id !== wireId) });
    },

    undo: () => {
      const s = get();
      const prev = s.past.at(-1);
      if (!prev) return;
      const { sim, mmReading } = recompute(prev, s.running, s.faults, s.sim.energizedCoils);
      set({ circuit: prev, past: s.past.slice(0, -1), future: [s.circuit, ...s.future], sim, mmReading });
    },

    redo: () => {
      const s = get();
      const next = s.future[0];
      if (!next) return;
      const { sim, mmReading } = recompute(next, s.running, s.faults, s.sim.energizedCoils);
      set({ circuit: next, past: [...s.past, s.circuit], future: s.future.slice(1), sim, mmReading });
    },

    setZoom: (zoom) => set({ zoom: Math.max(0.5, Math.min(2, zoom)) }),
    setPan: (x, y) => set({ pan: { x, y } }),
    toggleSnap: () => set({ snapToGrid: !get().snapToGrid }),

    loadCircuit: (c) => {
      const clone = structuredClone(c);
      const { sim, mmReading } = recompute(clone, false, {}, {});
      set({ circuit: clone, past: [], future: [], running: false, faults: {}, sim, mmReading, wireFrom: null });
    },

    saveCircuitAs: (name) => {
      const s = get();
      const id = uid();
      const savedCircuits = { ...s.savedCircuits, [id]: { name: name || 'Saved Panel', circuit: structuredClone(s.circuit), updated: Date.now() } };
      set({ savedCircuits, notice: `Saved "${name || 'Saved Panel'}" locally.` });
      persist();
    },

    clearCircuit: () => {
      commit({ components: [], wires: [] });
      set({ running: false });
    },

    playSim: () => {
      const s = get();
      const { sim, mmReading } = recompute(s.circuit, true, s.faults, s.sim.energizedCoils);
      set({ running: true, sim, mmReading });
    },

    pauseSim: () => {
      const s = get();
      const { sim, mmReading } = recompute(s.circuit, false, s.faults, {});
      set({ running: false, sim, mmReading });
    },

    stopSim: () => {
      const s = get();
      const { sim, mmReading } = recompute(s.circuit, false, s.faults, {});
      set({ running: false, sim, mmReading });
    },

    resetSim: () => {
      const s = get();
      const { sim, mmReading } = recompute(s.circuit, false, {}, {});
      set({ running: false, faults: {}, sim, mmReading });
    },

    toggleFault: (key) => {
      const s = get();
      const faults = { ...s.faults, [key]: !s.faults[key] };
      const { sim, mmReading } = recompute(s.circuit, s.running, faults, s.sim.energizedCoils);
      set({ faults, sim, mmReading });
    },

    setMmMode: (mmMode) => {
      const s = get();
      const mmReading = measureMultimeter(s.circuit, s.sim, mmMode, s.mmProbeA, s.mmProbeB);
      set({ mmMode, mmReading });
    },

    setMmProbe: (which, ref) => {
      const s = get();
      const mmProbeA = which === 'A' ? ref : s.mmProbeA;
      const mmProbeB = which === 'B' ? ref : s.mmProbeB;
      const mmReading = measureMultimeter(s.circuit, s.sim, s.mmMode, mmProbeA, mmProbeB);
      set({ mmProbeA, mmProbeB, mmReading });
    },

    checkCurrentMission: () => {
      const s = get();
      const mission = DV_LABS.flatMap((l) => l.levels).flatMap((lv) => lv.missions).find((m) => m.id === s.activeMissionId);
      if (!mission) return { ok: false, reason: 'No active mission.', awarded: 0 };
      const res = validateMission(mission, s.circuit, s.sim);
      if (!res.ok) return { ...res, awarded: 0 };
      const already = s.completedMissions.includes(mission.id);
      const awarded = already ? 0 : mission.points;
      if (!already) {
        set({
          completedMissions: [...s.completedMissions, mission.id],
          points: s.points + awarded,
        });
        persist();
      }
      return { ok: true, reason: awarded ? `${res.reason} (+${awarded} pts!)` : `${res.reason} (Already completed)`, awarded };
    },

    submitQuiz: (quizId, score, passScore) => {
      const s = get();
      const passed = score >= passScore;
      const prevBest = s.passedQuizzes[quizId];
      const awarded = passed && prevBest === undefined ? 50 : 0;
      if (passed) {
        set({
          passedQuizzes: { ...s.passedQuizzes, [quizId]: Math.max(score, prevBest ?? 0) },
          points: s.points + awarded,
        });
        persist();
      }
      return { passed, awarded };
    },
  };
});
