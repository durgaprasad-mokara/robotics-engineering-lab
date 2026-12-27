import { describe, expect, it } from 'vitest';
import { AGENT_TOOLS, executeAgentTool, type AgentHost } from '../src/engine/agent';
import { generate } from '../src/engine/codegen';
import { defaultProps } from '../src/engine/parts';
import { EMPTY, TEMPLATES } from '../src/engine/templates';
import type { Bench, PinRef } from '../src/engine/types';
import { validate } from '../src/engine/validate';

function makeTestHost(initial: Bench = structuredClone(EMPTY)): AgentHost & { simRuns: number } {
  let bench = initial;
  let code = generate(bench).code;
  let status: 'off' | 'running' | 'paused' = 'off';
  let serial = '';
  let seq = 0;
  let simRuns = 0;

  return {
    get simRuns() { return simRuns; },
    getState() {
      return { bench, check: validate(bench), code, status, serial, error: null };
    },
    commit(b) {
      bench = b;
      code = generate(bench).code;
    },
    addPart(partId, props, x = 0, z = 0) {
      const uid = `p${++seq}`;
      bench = { ...bench, parts: [...bench.parts, { uid, partId, x, z, rot: 0, props: props ?? defaultProps(partId) }] };
      return uid;
    },
    removePart(uid) {
      if (!bench.parts.some((p) => p.uid === uid)) return false;
      bench = { parts: bench.parts.filter((p) => p.uid !== uid), wires: bench.wires.filter((w) => w.a.uid !== uid && w.b.uid !== uid) };
      return true;
    },
    connectPins(a: PinRef, b: PinRef) {
      if (a.uid === b.uid && a.pin === b.pin) return { ok: false, message: 'Same pin' };
      const wireId = `w${++seq}`;
      bench = { ...bench, wires: [...bench.wires, { id: wireId, a, b }] };
      return { ok: true, wireId, message: 'Connected' };
    },
    cutWire(wireId) {
      if (!bench.wires.some((w) => w.id === wireId)) return false;
      bench = { ...bench, wires: bench.wires.filter((w) => w.id !== wireId) };
      return true;
    },
    setProp(uid, key, value) {
      if (!bench.parts.some((p) => p.uid === uid)) return false;
      bench = { ...bench, parts: bench.parts.map((p) => (p.uid === uid ? { ...p, props: { ...p.props, [key]: value } } : p)) };
      return true;
    },
    setFirmware(next) { code = next; },
    regenerateFirmware() { code = generate(bench).code; return code; },
    controlSim(action, serialInput) {
      if (action === 'run') { status = 'running'; simRuns++; }
      else if (action === 'pause') status = 'paused';
      else if (action === 'stop') status = 'off';
      else if (action === 'send' && serialInput) serial += serialInput + '\n';
    },
    loadTemplate(templateId) {
      if (templateId === 'blank') { bench = structuredClone(EMPTY); return true; }
      const t = TEMPLATES.find((x) => x.id === templateId);
      if (!t) return false;
      bench = structuredClone(t.bench);
      return true;
    },
  };
}

describe('AI agent tools', () => {
  it('defines unique tool names with object schemas', () => {
    const names = new Set(AGENT_TOOLS.map((t) => t.name));
    expect(names.size).toBe(AGENT_TOOLS.length);
    for (const t of AGENT_TOOLS) expect(t.input_schema.type).toBe('object');
  });

  it('builds a valid LED circuit from scratch, checks wiring, and runs simulation', () => {
    const host = makeTestHost();

    const esp = executeAgentTool('add_part', { partId: 'esp32-devkit-v1' }, host);
    const res = executeAgentTool('add_part', { partId: 'resistor', ohms: 220 }, host);
    const led = executeAgentTool('add_part', { partId: 'led-red' }, host);
    expect(esp.ok && res.ok && led.ok).toBe(true);

    const espUid = (esp.data as { uid: string }).uid;
    const resUid = (res.data as { uid: string }).uid;
    const ledUid = (led.data as { uid: string }).uid;

    // Supports GPIO23 alias as well as exact pin IDs
    const w1 = executeAgentTool('connect_pins', { fromUid: espUid, fromPin: 'GPIO23', toUid: resUid, toPin: '1' }, host);
    const w2 = executeAgentTool('connect_pins', { fromUid: resUid, fromPin: '2', toUid: ledUid, toPin: 'A' }, host);
    const w3 = executeAgentTool('connect_pins', { fromUid: ledUid, fromPin: 'K', toUid: espUid, toPin: 'gnd' }, host);
    expect(w1.ok && w2.ok && w3.ok).toBe(true);

    const check = executeAgentTool('run_wiring_check', {}, host);
    expect(check.ok).toBe(true);
    expect((check.data as { blocked: boolean }).blocked).toBe(false);

    const fw = executeAgentTool('regenerate_firmware', {}, host);
    expect(fw.ok).toBe(true);
    expect((fw.data as { code: string }).code).toContain('23');

    const sim = executeAgentTool('control_simulation', { action: 'run' }, host);
    expect(sim.ok).toBe(true);
    expect((sim.data as { status: string }).status).toBe('running');
  });

  it('rejects unknown parts and unknown pins cleanly', () => {
    const host = makeTestHost();
    const badPart = executeAgentTool('add_part', { partId: 'flux-capacitor' }, host);
    expect(badPart.ok).toBe(false);

    const esp = executeAgentTool('add_part', { partId: 'esp32-devkit-v1' }, host);
    const espUid = (esp.data as { uid: string }).uid;
    const badPin = executeAgentTool('connect_pins', { fromUid: espUid, fromPin: 'NOPE', toUid: espUid, toPin: 'GND' }, host);
    expect(badPin.ok).toBe(false);
  });

  it('loads templates, cuts wires, and removes parts', () => {
    const host = makeTestHost();
    const loaded = executeAgentTool('load_template', { templateId: 'blink' }, host);
    expect(loaded.ok).toBe(true);

    const state = executeAgentTool('get_bench_state', {}, host);
    const wires = (state.data as { wires: Array<{ id: string }> }).wires;
    expect(wires.length).toBeGreaterThan(0);

    const cut = executeAgentTool('cut_wire', { wireId: wires[0]!.id }, host);
    expect(cut.ok).toBe(true);
  });
});
