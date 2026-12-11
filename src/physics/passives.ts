/**
 * Real passive components and decoupling: the series RLC model of a capacitor (C, ESR, ESL), its
 * impedance and self-resonance, capacitors in parallel and their anti-resonance, the mounting
 * inductance a PCB adds, the target impedance of a power rail, and the DC-bias derating of class II
 * ceramics. Module 17, lesson 17.1.
 *
 * MODEL SPECIFICATION
 * - System: each capacitor is a lumped series C – ESR – ESL branch (ESL includes the part's own
 *   inductance plus the mounting inductance of its pads, vias and traces); branches sit in parallel
 *   between a rail and ground. Sinusoidal steady state at frequency f.
 * - Dynamics: Z = ESR + j(2πf·ESL − 1/(2πf·C)) for one branch; parallel branches add admittances.
 * - Boundary: the rail is driven by an ideal current (the load's current step), so |Z(f)| is the
 *   voltage ripple per ampere.
 * - Ignored: ESR's growth with frequency (skin effect, dielectric loss), the frequency dependence of
 *   C itself, the distributed nature of a plane (cavity resonances above a few hundred MHz), the
 *   regulator's own output impedance, and spreading inductance between capacitor and load.
 * - Valid when: the board is small next to the wavelength (f up to a few hundred MHz for a
 *   centimetre-scale board), and C, ESR, ESL are the values at the operating DC bias and temperature.
 * - Failure modes: using the nominal (0 V) capacitance of an X5R/X7R part at its working voltage
 *   (it can have lost more than half), and reading a datasheet's ESL as the mounted inductance
 *   (vias and traces typically add as much again or more).
 *
 * `dcBiasRetention` is an illustrative fit for teaching, not a datasheet: real curves depend on the
 * case size, rated voltage, dielectric and vendor, and must be read from the manufacturer's tool.
 */

import { cAbs, cAdd, cInv, complex, type Complex } from './complex';

export interface CapModel {
  /** capacitance at the working bias [F] */
  C: number;
  /** equivalent series resistance [Ω] */
  esr: number;
  /** equivalent series inductance, part plus mounting [H] */
  esl: number;
}

/** Impedance of one real capacitor at frequency f [Ω]. */
export function capImpedance(m: CapModel, f: number): Complex {
  const w = 2 * Math.PI * f;
  return complex(m.esr, w * m.esl - 1 / (w * m.C));
}

/** |Z| of one real capacitor [Ω]. */
export const capZ = (m: CapModel, f: number): number => cAbs(capImpedance(m, f));

/** Self-resonant frequency, f_SR = 1 / (2π √(ESL·C)) [Hz]: below it the part is a capacitor, above it an inductor. */
export const selfResonance = (m: Pick<CapModel, 'C' | 'esl'>): number => 1 / (2 * Math.PI * Math.sqrt(m.esl * m.C));

/** Reactance of an ideal capacitor, 1/(2πfC) [Ω]. */
export const capReactance = (C: number, f: number): number => 1 / (2 * Math.PI * f * C);

/** Reactance of an ideal inductor, 2πfL [Ω]. */
export const indReactance = (L: number, f: number): number => 2 * Math.PI * f * L;

/** Impedance of capacitors in parallel at f (`count` identical copies of each model) [Ω]. */
export function parallelImpedance(parts: readonly { model: CapModel; count?: number }[], f: number): Complex {
  let y = complex(0);
  for (const { model, count = 1 } of parts) {
    const yk = cInv(capImpedance(model, f));
    y = cAdd(y, { re: yk.re * count, im: yk.im * count });
  }
  return cInv(y);
}

/** |Z| of capacitors in parallel [Ω]. */
export const parallelZ = (parts: readonly { model: CapModel; count?: number }[], f: number): number => cAbs(parallelImpedance(parts, f));

/**
 * The anti-resonance of two capacitors in parallel: between their self-resonances the larger one is
 * already inductive and the smaller still capacitive, and the two branches resonate as a parallel
 * tank where their reactances cancel, X₁ + X₂ = 0. For lossless branches that is exactly
 * ω² = (1/C₁ + 1/C₂) / (ESL₁ + ESL₂), close to 1 / ((ESL₁ + ESL₂)·C₂) when C₁ ≫ C₂ [Hz].
 */
export const antiResonance = (big: Pick<CapModel, 'C' | 'esl'>, small: Pick<CapModel, 'C' | 'esl'>): number =>
  Math.sqrt((1 / big.C + 1 / small.C) / (big.esl + small.esl)) / (2 * Math.PI);

/**
 * The height of the anti-resonance peak for small losses: at f_AR the branch reactances are ±X, and
 * the tank's impedance is |Z| ≈ X² / (ESR₁ + ESR₂) [Ω]. More ESR, a lower peak: losses damp it.
 */
export function antiResonancePeak(big: CapModel, small: CapModel): number {
  const w = 2 * Math.PI * antiResonance(big, small);
  const X = w * big.esl - 1 / (w * big.C);
  return (X * X) / (big.esr + small.esr);
}

/** Target impedance of a rail: the ripple allowed over the load's current step, Z = ΔV / ΔI [Ω]. */
export const targetImpedance = (dV: number, dI: number): number => dV / dI;

/** Allowed ripple from a rail voltage and a tolerance fraction (e.g. 3.3 V ± 3 %) [V]. */
export const allowedRipple = (V: number, tol: number): number => V * tol;

/**
 * How high in frequency a capacitor bank holds the rail below Z_target: the frequency where the
 * total mounted inductance alone reaches it, f_max = Z_target / (2π·L_total) [Hz].
 */
export const inductiveLimit = (zTarget: number, lTotal: number): number => zTarget / (2 * Math.PI * lTotal);

/** The lowest frequency a capacitance C holds the rail below Z_target, f_min = 1 / (2π·C·Z_target) [Hz]. */
export const capacitiveLimit = (zTarget: number, C: number): number => 1 / (2 * Math.PI * C * zTarget);

/**
 * Loop inductance of one via pair or trace, from a rule of thumb used in layout reviews:
 * about 1 nH per millimetre of current loop length. Illustrative only.
 */
export const loopInductance = (loopMm: number, nhPerMm = 1): number => loopMm * nhPerMm * 1e-9;

/**
 * Fraction of nominal capacitance a class II ceramic keeps at DC bias V, as an illustrative fit
 * C/C₀ = 1 / (1 + (V/V₅₀)²), where V₅₀ is the bias at which it has lost half. Not a datasheet.
 */
export const dcBiasRetention = (V: number, V50: number): number => 1 / (1 + (V / V50) ** 2);

/** Worst-case effective capacitance: nominal × DC-bias retention × (1 − tolerance) × (1 − temperature loss). */
export const effectiveCapacitance = (C0: number, retention: number, tol: number, tempLoss: number): number =>
  C0 * retention * (1 - tol) * (1 - tempLoss);

/** Logarithmically spaced frequencies from f1 to f2, n points [Hz]. */
export function logspace(f1: number, f2: number, n: number): number[] {
  const a = Math.log10(f1);
  const b = Math.log10(f2);
  return Array.from({ length: n }, (_, i) => 10 ** (a + ((b - a) * i) / (n - 1)));
}
