import { describe, expect, it } from 'vitest';
import { cAbs } from '~/physics/complex';
import {
  antiResonance,
  antiResonancePeak,
  capacitiveLimit,
  capImpedance,
  capReactance,
  capZ,
  dcBiasRetention,
  effectiveCapacitance,
  indReactance,
  inductiveLimit,
  logspace,
  parallelZ,
  selfResonance,
  targetImpedance,
  type CapModel,
} from '~/physics/passives';

const c100n: CapModel = { C: 100e-9, esr: 0.02, esl: 1e-9 };
const c10u: CapModel = { C: 10e-6, esr: 0.005, esl: 1e-9 };

describe('one real capacitor (closed forms)', () => {
  it('self-resonates at 1/(2π√(LC)): 100 nF with 1 nH at 15.9 MHz', () => {
    expect(selfResonance(c100n) / 1e6).toBeCloseTo(15.915, 3);
  });
  it('is purely its ESR at self-resonance', () => {
    const z = capImpedance(c100n, selfResonance(c100n));
    expect(z.re).toBe(0.02);
    expect(Math.abs(z.im)).toBeLessThan(1e-9);
  });
  it('limits: a capacitor far below f_SR, an inductor far above', () => {
    expect(capZ(c100n, 1e3) / capReactance(c100n.C, 1e3)).toBeCloseTo(1, 4);
    expect(capZ(c100n, 1e10) / indReactance(c100n.esl, 1e10)).toBeCloseTo(1, 4);
  });
});

describe('capacitors in parallel', () => {
  it('N identical parts divide the impedance by N at every frequency', () => {
    for (const f of [1e4, 1e6, 1e8]) expect(parallelZ([{ model: c100n, count: 4 }], f)).toBeCloseTo(capZ(c100n, f) / 4, 12);
  });
  it('a big and a small part anti-resonate where their reactances cancel, at the predicted height', () => {
    const parts = [{ model: c10u }, { model: c100n }];
    let best = { f: 0, z: 0 };
    for (const f of logspace(selfResonance(c10u), selfResonance(c100n), 20001)) {
      const z = parallelZ(parts, f);
      if (z > best.z) best = { f, z };
    }
    // the lossless formula: ESR shifts the lossy peak by about 1 % for these parts
    expect(Math.abs(best.f / antiResonance(c10u, c100n) - 1)).toBeLessThan(0.03);
    // X²/(ESR₁ + ESR₂) is the small-loss estimate; the true peak sits a few per cent above it here
    expect(best.z / antiResonancePeak(c10u, c100n)).toBeGreaterThan(0.9);
    expect(best.z / antiResonancePeak(c10u, c100n)).toBeLessThan(1.1);
    // the tank peak rises above either part alone
    expect(best.z).toBeGreaterThan(capZ(c10u, best.f));
    expect(best.z).toBeGreaterThan(capZ(c100n, best.f));
  });
  it('more ESR lowers the anti-resonance peak', () => {
    const lossy = { ...c100n, esr: 0.2 };
    expect(antiResonancePeak(c10u, lossy)).toBeLessThan(antiResonancePeak(c10u, c100n));
  });
});

describe('target impedance and derating', () => {
  it('Z_target = ΔV/ΔI: 3.3 V ± 3 % over a 0.5 A step is about 0.2 Ω', () => {
    expect(targetImpedance(3.3 * 0.03, 0.5)).toBeCloseTo(0.198, 12);
  });
  it('the band a bank covers runs from 1/(2πCZ) up to Z/(2πL)', () => {
    const z = 0.198;
    expect(capacitiveLimit(z, 10e-6)).toBeCloseTo(1 / (2 * Math.PI * 10e-6 * z), 9);
    expect(inductiveLimit(z, 1e-9) / 1e6).toBeCloseTo(31.51, 2);
    // at both band edges the ideal element alone just reaches Z_target
    expect(capReactance(10e-6, capacitiveLimit(z, 10e-6))).toBeCloseTo(z, 12);
    expect(indReactance(1e-9, inductiveLimit(z, 1e-9))).toBeCloseTo(z, 12);
  });
  it('DC bias: half the capacitance is gone at V₅₀, none at 0 V', () => {
    expect(dcBiasRetention(0, 3)).toBe(1);
    expect(dcBiasRetention(3, 3)).toBe(0.5);
    expect(effectiveCapacitance(10e-6, 0.5, 0.1, 0.15)).toBeCloseTo(10e-6 * 0.5 * 0.9 * 0.85, 15);
  });
  it('logspace hits both ends', () => {
    const f = logspace(1e3, 1e9, 7);
    expect(f[0]).toBeCloseTo(1e3, 6);
    expect(f[6] / 1e9).toBeCloseTo(1, 12);
    expect(cAbs({ re: 3, im: 4 })).toBe(5);
  });
});
