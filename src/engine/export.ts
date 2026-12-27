import { generate } from './codegen';
import { labels, refLabel } from './nets';
import { PART } from './parts';
import { TEMPLATES } from './templates';
import type { Bench } from './types';
import { ASSUMPTIONS, validate } from './validate';

export function bom(bench: Bench) {
  const rows = new Map<string, { name: string; mpn: string; qty: number; trust: string }>();
  for (const p of bench.parts) {
    const d = PART[p.partId];
    if (!d) continue;
    const name = p.partId === 'resistor' ? `Resistor ${ohms(p.props.ohms!)}` : d.name;
    const r = rows.get(name) ?? { name, mpn: d.mpn, qty: 0, trust: d.trust };
    r.qty++; rows.set(name, r);
  }
  return [...rows.values()];
}
export const ohms = (r: number) => (r >= 1e6 ? `${r / 1e6} MΩ` : r >= 1000 ? `${r / 1000} kΩ` : `${r} Ω`);

/** Project document in Markdown, built only from what is on the bench. */
export function projectDoc(name: string, bench: Bench, code: string, date: string, templateId?: string): string {
  const v = validate(bench);
  const lb = labels(bench);
  const t = TEMPLATES.find((x) => x.id === templateId);
  const g = generate(bench);
  const n = (s: string) => v.findings.filter((f) => f.severity === s).length;
  const L: string[] = [`# ${name}`, '', `Generated ${date} by EngineeringVerse AI. Check every rating against your own parts before you build.`, ''];
  if (t) L.push('## Problem', '', t.problem, '', '## Requirements', '', ...t.requirements.map((r) => `- ${r}`), '');
  L.push('## Bill of materials', '', '| Qty | Part | Part number | Ratings |', '|---:|---|---|---|', ...bom(bench).map((r) => `| ${r.qty} | ${r.name} | ${r.mpn} | ${{ datasheet: 'read in datasheet', mixed: 'partly checked', unverified: 'not checked: use your datasheet' }[r.trust]} |`), '');
  L.push('## Wiring', '', '| From | To |', '|---|---|', ...bench.wires.map((w) => `| ${refLabel(bench, w.a)} | ${refLabel(bench, w.b)} |`), '');
  L.push('## Power', '', '| Supply | Average | Peak | Limit |', '|---|---:|---:|---:|', ...v.supplies.map((s) => `| ${s.label} | ${Math.round(s.typ)} mA | ${Math.round(s.peak)} mA | ${Math.round(s.maxA * 1000)} mA |`), '');
  L.push('## Wiring check', '', `${n('danger')} dangerous, ${n('error')} errors, ${n('warning')} warnings.`, '', ...v.findings.map((f) => `- **${f.severity.toUpperCase()}: ${f.title}.** ${f.detail} ${f.fix}`), '', 'Assumptions:', '', ...ASSUMPTIONS.map((a) => `- ${a}`), '');
  L.push('## Firmware', '', ...(g.libs.length ? ['Libraries: ' + g.libs.join(', '), ''] : []), '```cpp', code.trimEnd(), '```', '');
  if (t) L.push('## Test', '', t.test, '', '## Calibration', '', t.calibrate, '', '## Deployment', '', t.deploy, '');
  L.push('## Troubleshooting', '', ...[...new Set(bench.parts.map((p) => p.partId))].flatMap((id) => PART[id]!.faults.map((f) => `- ${PART[id]!.name}: ${f.symptom}. ${f.check}`)), '', '## Safety', '', ...[...new Set(bench.parts.map((p) => PART[p.partId]!.safety))].map((s) => `- ${s}`), '');
  void lb;
  return L.join('\n');
}

/** Facts given to the AI assistant, so that it answers from the bench and not from guesses. */
export function aiContext(bench: Bench, code: string, partId?: string): string {
  const v = validate(bench);
  const lb = labels(bench);
  const ids = new Set(bench.parts.map((p) => p.partId));
  if (partId) ids.add(partId);
  const part = (id: string) => {
    const d = PART[id]!;
    return `${d.name} [ratings: ${d.trust}; ${d.trustNote}]\n  specs: ${d.specs.map((s) => `${s.k} ${s.v}`).join('; ')}\n  pins: ${d.pins.map((p) => p.label + (p.gpio !== undefined ? `(GPIO${p.gpio}${p.inputOnly ? ' input-only' : ''}${p.strap ? ' strapping' : ''})` : '')).join(', ')}\n  limits: ${d.limits.join('; ')}`;
  };
  return [
    partId ? `The user is looking at: ${PART[partId]!.name}` : '',
    `PARTS\n${[...ids].map(part).join('\n')}`,
    `ON THE BENCH: ${bench.parts.map((p) => `${lb[p.uid]} [uid=${p.uid}, partId=${p.partId}]` + (p.partId === 'resistor' ? ` (${ohms(p.props.ohms!)})` : '')).join(', ') || 'nothing yet'}`,
    `WIRES: ${bench.wires.map((w) => `${w.id}: ${refLabel(bench, w.a)} to ${refLabel(bench, w.b)}`).join('; ') || 'none'}`,
    `CHECKER FINDINGS: ${v.findings.map((f) => `[${f.severity}] ${f.title}`).join('; ') || 'none'}`,
    `CURRENT SKETCH:\n${code.slice(0, 9000)}`,
  ].filter(Boolean).join('\n\n');
}
