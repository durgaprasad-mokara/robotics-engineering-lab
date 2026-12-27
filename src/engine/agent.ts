import { generate } from './codegen';
import { labels, refLabel } from './nets';
import { defaultProps, PART, pinOf } from './parts';
import { TEMPLATES } from './templates';
import type { Bench, PinRef } from './types';
import { validate, type Validation } from './validate';

export interface AgentToolDef {
  name: string;
  description: string;
  input_schema: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
}

export interface AgentAction {
  name: string;
  ok: boolean;
  summary: string;
}

export interface AgentHost {
  getState(): {
    bench: Bench;
    check: Validation;
    code: string;
    status: 'off' | 'running' | 'paused';
    serial: string;
    error: { msg: string; line: number } | null;
  };
  commit(bench: Bench): void;
  addPart(partId: string, props?: Record<string, number>, x?: number, z?: number): string;
  removePart(uid: string): boolean;
  connectPins(a: PinRef, b: PinRef): { ok: boolean; wireId?: string; message: string };
  cutWire(wireId: string): boolean;
  setProp(uid: string, key: string, value: number): boolean;
  setFirmware(code: string, note: string): void;
  regenerateFirmware(): string;
  controlSim(action: 'run' | 'pause' | 'stop' | 'send', serialInput?: string): void;
  loadTemplate(templateId: string): boolean;
}

export const AGENT_TOOLS: AgentToolDef[] = [
  {
    name: 'list_parts_catalog',
    description: 'List all available electronic parts in the library with their partId, name, category, and pin IDs/labels.',
    input_schema: {
      type: 'object',
      properties: {
        category: { type: 'string', description: 'Optional category filter (Controllers, Sensors, Communication, Power, Outputs, Passives, Antennas).' },
      },
    },
  },
  {
    name: 'list_templates',
    description: 'List starter circuit templates that can be loaded onto the bench.',
    input_schema: { type: 'object', properties: {} },
  },
  {
    name: 'get_bench_state',
    description: 'Inspect the current bench: placed parts (with uid, label, partId, props, pins), wires (with id, from, to), wiring checker findings, and simulation status/serial output.',
    input_schema: { type: 'object', properties: {} },
  },
  {
    name: 'add_part',
    description: 'Place a new part onto the 3D bench. Returns the new part uid and label.',
    input_schema: {
      type: 'object',
      properties: {
        partId: { type: 'string', description: 'Exact partId from list_parts_catalog (e.g. "esp32-devkit-v1", "led-red", "resistor", "bme280").' },
        ohms: { type: 'number', description: 'Resistance in ohms (only for partId "resistor", e.g. 220, 330, 1000).' },
        x: { type: 'number', description: 'Optional X coordinate on the bench.' },
        z: { type: 'number', description: 'Optional Z coordinate on the bench.' },
      },
      required: ['partId'],
    },
  },
  {
    name: 'remove_part',
    description: 'Remove a placed part (and its connected wires) from the bench by its uid.',
    input_schema: {
      type: 'object',
      properties: { uid: { type: 'string', description: 'The uid of the placed part.' } },
      required: ['uid'],
    },
  },
  {
    name: 'connect_pins',
    description: 'Wire two pins together on the bench. Use uids from get_bench_state or add_part, and pin IDs or labels.',
    input_schema: {
      type: 'object',
      properties: {
        fromUid: { type: 'string', description: 'UID of the first part.' },
        fromPin: { type: 'string', description: 'Pin ID or label on the first part (e.g. "D23", "3V3", "GND", "1").' },
        toUid: { type: 'string', description: 'UID of the second part.' },
        toPin: { type: 'string', description: 'Pin ID or label on the second part (e.g. "A", "K", "VCC", "2").' },
      },
      required: ['fromUid', 'fromPin', 'toUid', 'toPin'],
    },
  },
  {
    name: 'cut_wire',
    description: 'Remove a wire from the bench by its wireId (from get_bench_state).',
    input_schema: {
      type: 'object',
      properties: { wireId: { type: 'string', description: 'The wire ID to remove.' } },
      required: ['wireId'],
    },
  },
  {
    name: 'set_part_prop',
    description: 'Update a numeric property on a placed part (e.g. resistor "ohms", potentiometer "pos", supply "usb").',
    input_schema: {
      type: 'object',
      properties: {
        uid: { type: 'string', description: 'UID of the placed part.' },
        key: { type: 'string', description: 'Property key.' },
        value: { type: 'number', description: 'Numeric value.' },
      },
      required: ['uid', 'key', 'value'],
    },
  },
  {
    name: 'set_firmware',
    description: 'Write Arduino C++ firmware into the code editor (saves a version snapshot first).',
    input_schema: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'Complete Arduino C++ sketch.' },
        note: { type: 'string', description: 'Short version note describing the change.' },
      },
      required: ['code'],
    },
  },
  {
    name: 'regenerate_firmware',
    description: 'Regenerate Arduino C++ firmware automatically from the current bench wiring.',
    input_schema: { type: 'object', properties: {} },
  },
  {
    name: 'run_wiring_check',
    description: 'Run the electrical wiring checker on the current bench and return all findings and power budget.',
    input_schema: { type: 'object', properties: {} },
  },
  {
    name: 'control_simulation',
    description: 'Start, pause, stop, or send serial text to the virtual circuit simulator.',
    input_schema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['run', 'pause', 'stop', 'send'], description: 'Simulation action.' },
        serialInput: { type: 'string', description: 'Text to send over serial when action is "send".' },
      },
      required: ['action'],
    },
  },
  {
    name: 'load_template',
    description: 'Load a starter project template onto the bench (replaces current bench). Use "blank" for an empty bench.',
    input_schema: {
      type: 'object',
      properties: { templateId: { type: 'string', description: 'Template ID from list_templates, or "blank".' } },
      required: ['templateId'],
    },
  },
];

function resolvePin(partId: string, query: string): string | null {
  const def = PART[partId];
  if (!def) return null;
  const q = query.trim();
  const exact = def.pins.find((p) => p.id === q);
  if (exact) return exact.id;
  const ql = q.toLowerCase();
  const byId = def.pins.find((p) => p.id.toLowerCase() === ql);
  if (byId) return byId.id;
  const byLabel = def.pins.find((p) => p.label.toLowerCase() === ql);
  if (byLabel) return byLabel.id;
  const gpioMatch = /^gpio\s*(\d+)$/i.exec(q);
  if (gpioMatch) {
    const n = Number(gpioMatch[1]);
    const byGpio = def.pins.find((p) => p.gpio === n);
    if (byGpio) return byGpio.id;
  }
  return null;
}

export function executeAgentTool(
  name: string,
  input: Record<string, unknown>,
  host: AgentHost,
): { ok: boolean; summary: string; data: unknown } {
  const str = (k: string) => (typeof input[k] === 'string' ? (input[k] as string).trim() : '');
  const num = (k: string) => (typeof input[k] === 'number' && Number.isFinite(input[k]) ? (input[k] as number) : undefined);

  switch (name) {
    case 'list_parts_catalog': {
      const cat = str('category').toLowerCase();
      const parts = Object.values(PART)
        .filter((p) => !cat || p.category.toLowerCase() === cat)
        .map((p) => ({
          partId: p.id,
          name: p.name,
          category: p.category,
          pins: p.pins.map((pin) => ({ id: pin.id, label: pin.label, kind: pin.kind, ...(pin.gpio !== undefined ? { gpio: pin.gpio } : {}) })),
        }));
      return { ok: true, summary: `Listed ${parts.length} parts`, data: parts };
    }

    case 'list_templates': {
      const list = TEMPLATES.map((t) => ({ id: t.id, name: t.name, problem: t.problem }));
      return { ok: true, summary: `Listed ${list.length} templates`, data: list };
    }

    case 'get_bench_state': {
      const s = host.getState();
      const lb = labels(s.bench);
      const parts = s.bench.parts.map((p) => ({
        uid: p.uid,
        label: lb[p.uid] ?? p.partId,
        partId: p.partId,
        name: PART[p.partId]?.name ?? p.partId,
        x: p.x,
        z: p.z,
        props: p.props,
        pins: (PART[p.partId]?.pins ?? []).map((pin) => pin.id),
      }));
      const wires = s.bench.wires.map((w) => ({
        id: w.id,
        from: `${w.a.uid}.${w.a.pin} (${refLabel(s.bench, w.a)})`,
        to: `${w.b.uid}.${w.b.pin} (${refLabel(s.bench, w.b)})`,
      }));
      return {
        ok: true,
        summary: `Inspected bench (${parts.length} parts, ${wires.length} wires)`,
        data: {
          parts,
          wires,
          blocked: s.check.blocked,
          findings: s.check.findings.map((f) => ({ severity: f.severity, title: f.title, detail: f.detail, fix: f.fix })),
          status: s.status,
          serialTail: s.serial.slice(-1000),
          error: s.error,
        },
      };
    }

    case 'add_part': {
      const partId = str('partId');
      const def = PART[partId];
      if (!def) return { ok: false, summary: `Unknown partId "${partId}"`, data: { error: `Unknown partId "${partId}". Call list_parts_catalog first.` } };
      const ohms = num('ohms');
      const props = ohms !== undefined && partId === 'resistor' ? { ...defaultProps(partId), ohms } : undefined;
      const uid = host.addPart(partId, props, num('x'), num('z'));
      const lb = labels(host.getState().bench);
      const label = lb[uid] ?? def.name;
      return {
        ok: true,
        summary: `Added ${label} (${def.name})`,
        data: { uid, label, partId, pins: def.pins.map((p) => p.id) },
      };
    }

    case 'remove_part': {
      const uid = str('uid');
      if (!uid) return { ok: false, summary: 'Missing uid', data: { error: 'uid is required.' } };
      const ok = host.removePart(uid);
      return ok
        ? { ok: true, summary: `Removed part ${uid}`, data: { removed: uid } }
        : { ok: false, summary: `Part ${uid} not found`, data: { error: `No part with uid "${uid}" on bench.` } };
    }

    case 'connect_pins': {
      const fromUid = str('fromUid'), fromPinRaw = str('fromPin');
      const toUid = str('toUid'), toPinRaw = str('toPin');
      const { bench } = host.getState();
      const fromInst = bench.parts.find((p) => p.uid === fromUid);
      const toInst = bench.parts.find((p) => p.uid === toUid);
      if (!fromInst) return { ok: false, summary: `Part ${fromUid} not found`, data: { error: `Part "${fromUid}" not found.` } };
      if (!toInst) return { ok: false, summary: `Part ${toUid} not found`, data: { error: `Part "${toUid}" not found.` } };
      const fromPin = resolvePin(fromInst.partId, fromPinRaw);
      const toPin = resolvePin(toInst.partId, toPinRaw);
      if (!fromPin) return { ok: false, summary: `Unknown pin ${fromPinRaw}`, data: { error: `Pin "${fromPinRaw}" not found on ${fromInst.partId}. Valid: ${PART[fromInst.partId]?.pins.map((p) => p.id).join(', ')}` } };
      if (!toPin) return { ok: false, summary: `Unknown pin ${toPinRaw}`, data: { error: `Pin "${toPinRaw}" not found on ${toInst.partId}. Valid: ${PART[toInst.partId]?.pins.map((p) => p.id).join(', ')}` } };

      const a: PinRef = { uid: fromUid, pin: fromPin };
      const b: PinRef = { uid: toUid, pin: toPin };
      const res = host.connectPins(a, b);
      if (!res.ok) return { ok: false, summary: res.message, data: { error: res.message } };
      const after = host.getState();
      const fromLbl = refLabel(after.bench, a);
      const toLbl = refLabel(after.bench, b);
      const dangers = after.check.findings.filter((f) => f.severity === 'danger').map((f) => `${f.title}: ${f.fix}`);
      return {
        ok: true,
        summary: `Wired ${fromLbl} ↔ ${toLbl}`,
        data: { wireId: res.wireId, from: fromLbl, to: toLbl, dangers },
      };
    }

    case 'cut_wire': {
      const wireId = str('wireId');
      if (!wireId) return { ok: false, summary: 'Missing wireId', data: { error: 'wireId is required.' } };
      const ok = host.cutWire(wireId);
      return ok
        ? { ok: true, summary: `Cut wire ${wireId}`, data: { removed: wireId } }
        : { ok: false, summary: `Wire ${wireId} not found`, data: { error: `No wire with id "${wireId}".` } };
    }

    case 'set_part_prop': {
      const uid = str('uid'), key = str('key'), value = num('value');
      if (!uid || !key || value === undefined) return { ok: false, summary: 'Invalid property arguments', data: { error: 'uid, key, and numeric value are required.' } };
      const ok = host.setProp(uid, key, value);
      return ok
        ? { ok: true, summary: `Set ${uid}.${key} = ${value}`, data: { uid, key, value } }
        : { ok: false, summary: `Part ${uid} not found`, data: { error: `No part with uid "${uid}".` } };
    }

    case 'set_firmware': {
      const code = typeof input.code === 'string' ? input.code : '';
      const note = str('note') || 'Before AI agent edit';
      if (!code.trim()) return { ok: false, summary: 'Empty firmware code', data: { error: 'code must be non-empty.' } };
      host.setFirmware(code, note);
      return { ok: true, summary: 'Updated firmware in editor', data: { lines: code.split('\n').length } };
    }

    case 'regenerate_firmware': {
      const code = host.regenerateFirmware();
      return { ok: true, summary: 'Regenerated firmware from wiring', data: { lines: code.split('\n').length, code: code.slice(0, 4000) } };
    }

    case 'run_wiring_check': {
      const s = host.getState();
      const v = validate(s.bench);
      const errCount = v.findings.filter((f) => f.severity === 'danger' || f.severity === 'error').length;
      return {
        ok: true,
        summary: `Wiring check: ${errCount} errors/dangers, ${v.findings.length} total findings`,
        data: {
          blocked: v.blocked,
          findings: v.findings.map((f) => ({ severity: f.severity, title: f.title, detail: f.detail, fix: f.fix })),
          supplies: v.supplies.map((sup) => ({ label: sup.label, typMa: Math.round(sup.typ), peakMa: Math.round(sup.peak), maxMa: Math.round(sup.maxA * 1000) })),
        },
      };
    }

    case 'control_simulation': {
      const action = str('action') as 'run' | 'pause' | 'stop' | 'send';
      if (!['run', 'pause', 'stop', 'send'].includes(action)) {
        return { ok: false, summary: `Invalid action "${action}"`, data: { error: 'action must be run, pause, stop, or send.' } };
      }
      host.controlSim(action, str('serialInput'));
      const s = host.getState();
      return {
        ok: !s.error,
        summary: s.error ? `Simulation error: ${s.error.msg}` : `Simulation ${action} → ${s.status}`,
        data: { status: s.status, error: s.error, serialTail: s.serial.slice(-1000) },
      };
    }

    case 'load_template': {
      const templateId = str('templateId');
      const ok = host.loadTemplate(templateId);
      return ok
        ? { ok: true, summary: `Loaded template "${templateId}"`, data: { templateId } }
        : { ok: false, summary: `Unknown template "${templateId}"`, data: { error: `Unknown template "${templateId}". Call list_templates first.` } };
    }

    default:
      return { ok: false, summary: `Unknown tool "${name}"`, data: { error: `Unknown tool "${name}".` } };
  }
}

export function describePinRef(bench: Bench, ref: PinRef): string {
  const part = bench.parts.find((p) => p.uid === ref.uid);
  const pin = part ? pinOf(part.partId, ref.pin) : undefined;
  return `${refLabel(bench, ref)}${pin?.gpio !== undefined ? ` (GPIO${pin.gpio})` : ''}`;
}

export function defaultGeneratedCode(bench: Bench): string {
  return generate(bench).code;
}
