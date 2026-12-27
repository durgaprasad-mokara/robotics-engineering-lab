/** Closed-form engineering calculators. Each is covered by tests/calc.test.ts. */

export const fspl = (km: number, mhz: number) => 20 * Math.log10(km) + 20 * Math.log10(mhz) + 32.44;

export function linkBudget(i: { txDbm: number; txGain: number; rxGain: number; loss: number; km: number; mhz: number; sens: number; fade: number }) {
  const eirp = i.txDbm + i.txGain - i.loss;
  const path = fspl(i.km, i.mhz);
  const rx = eirp - path + i.rxGain - i.fade;
  return { eirp, erp: eirp - 2.15, path, rx, margin: rx - i.sens };
}

/** LoRa time on air in ms (Semtech SX1276 formula). Header on, CRC on, 8-symbol preamble. */
export function airtime(sf: number, bwKHz: number, bytes: number, cr = 1) {
  const ts = 2 ** sf / bwKHz;
  const de = ts > 16 ? 1 : 0;
  const sym = 8 + Math.max(Math.ceil((8 * bytes - 4 * sf + 28 + 16) / (4 * (sf - 2 * de))) * (cr + 4), 0);
  return (8 + 4.25) * ts + sym * ts;
}
/** Typical SX1276 sensitivity at 125 kHz, dBm. */
export const SENS: Record<number, number> = { 7: -123, 8: -126, 9: -129, 10: -132, 11: -134.5, 12: -137 };

export type Bridge = 'quarter' | 'half' | 'full';
/** Bridge output for strain in microstrain. Half and full are bending arrangements (2 and 4 active arms). */
export function bridge(i: { type: Bridge; gf: number; ue: number; vex: number; gain: number; vref: number; bits: number }) {
  const e = i.ue * 1e-6 * i.gf;
  const out = i.type === 'quarter' ? i.vex * (e / (4 + 2 * e)) : i.type === 'half' ? (i.vex * e) / 2 : i.vex * e;
  const amp = out * i.gain;
  return { mV: out * 1000, mVV: (out / i.vex) * 1000, amp, counts: Math.round((amp / i.vref) * 2 ** i.bits), saturated: Math.abs(amp) > i.vref };
}

export function solar(i: { wh: number; sun: number; eff: number; days: number; vbat: number; dod: number }) {
  const panel = i.wh / (i.sun * i.eff);
  const ah = (i.wh * i.days) / (i.vbat * i.dod);
  return { panel, ah, charge: (panel / i.vbat) * 1.25 };
}

export function divider(vin: number, r1: number, r2: number) {
  const i = vin / (r1 + r2);
  return { vout: i * r2, mA: i * 1000, p1: i * i * r1 * 1000, p2: i * i * r2 * 1000 };
}
export const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
/** Next standard E12 value that is not lower than `r`, so current never exceeds the target. */
export function e12Up(r: number) {
  const d = 10 ** Math.floor(Math.log10(r));
  return ([...E12, 10].find((x) => x * d >= r * 0.99999) ?? 10) * d;
}
export function ledResistor(vs: number, vf: number, mA: number) {
  const r = (vs - vf) / (mA / 1000);
  const std = e12Up(r);
  const i = (vs - vf) / std;
  return { r, std, mA: i * 1000, mW: i * i * std * 1000 };
}
