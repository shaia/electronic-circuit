import { describe, expect, it } from 'vitest';
import {
  divider,
  elementPowers,
  equivalentOf,
  loadingError,
  loadPoint,
  maxPower,
  nortonOf,
  parallelR,
  seriesR,
  solveCircuit,
  terminalLine,
  theveninOf,
  type Circuit,
  type Solution,
} from '~/physics/circuits';

type Ok = Extract<Solution, { ok: true }>;
const solved = (c: Circuit): Ok => {
  const s = solveCircuit(c);
  if (!s.ok) throw new Error(`circuit did not solve: ${s.reason}`);
  return s;
};

/** V → R1 → node 2 → R2 → ground: the loaded divider of lesson 2.1 (node 1 is the source's +). */
const dividerCircuit = (V: number, R1: number, R2: number): Circuit => ({
  nodes: 3,
  elements: [
    { kind: 'V', a: 0, b: 1, emf: V, r: 0 },
    { kind: 'R', a: 1, b: 2, R: R1 },
    { kind: 'R', a: 2, b: 0, R: R2 },
  ],
});

/** Two ideal sources feeding one node: 12 V through 3 Ω, 3 V through 3 Ω, 6 Ω to ground. */
const twoSource: Circuit = {
  nodes: 4,
  elements: [
    { kind: 'V', a: 0, b: 1, emf: 12, r: 0 },
    { kind: 'R', a: 1, b: 2, R: 3 },
    { kind: 'R', a: 2, b: 0, R: 6 },
    { kind: 'R', a: 2, b: 3, R: 3 },
    { kind: 'V', a: 0, b: 3, emf: 3, r: 0 },
  ],
};

describe('series, parallel and the divider (closed forms)', () => {
  it('adds resistances in series and conductances in parallel', () => {
    expect(seriesR(1e3, 2.2e3, 4.7e3)).toBe(7.9e3);
    expect(parallelR(6, 3)).toBeCloseTo(2, 12);
    expect(parallelR(1e3, Infinity)).toBeCloseTo(1e3, 9);
  });
  it('divides a voltage in proportion to resistance', () => {
    expect(divider(12, 4e3, 12e3)).toBeCloseTo(9, 12);
  });
});

describe('the nodal solver against hand nodal analysis', () => {
  it('solves the two-source node: (12 − V)/3 + (3 − V)/3 = V/6 gives V = 6 V', () => {
    const s = solved(twoSource);
    expect(s.V[2]).toBeCloseTo(6, 12);
    expect(s.I[1]).toBeCloseTo(2, 12); // (12 − 6)/3 into the node
    expect(s.I[3]).toBeCloseTo(1, 12); // (6 − 3)/3 out towards the 3 V source
  });
  it('conserves power: the sources deliver what the resistors dissipate', () => {
    const s = solved(twoSource);
    const total = elementPowers(twoSource, s).reduce((a, p) => a + p, 0);
    expect(Math.abs(total)).toBeLessThan(1e-12);
  });
  it('drives a current source into a resistor: V = IR', () => {
    const c: Circuit = { nodes: 2, elements: [{ kind: 'I', a: 0, b: 1, I: 2e-3 }, { kind: 'R', a: 1, b: 0, R: 5e3 }] };
    expect(solved(c).V[1]).toBeCloseTo(10, 12);
  });
  it('refuses a shorted ideal source and a current source with no return path', () => {
    expect(solveCircuit({ nodes: 2, elements: [{ kind: 'V', a: 0, b: 1, emf: 5, r: 0 }, { kind: 'wire', a: 0, b: 1 }] })).toMatchObject({ ok: false, reason: 'short' });
    expect(solveCircuit({ nodes: 2, elements: [{ kind: 'I', a: 0, b: 1, I: 1 }] })).toMatchObject({ ok: false, reason: 'conflict' });
    const series: Circuit = {
      nodes: 3,
      elements: [{ kind: 'I', a: 0, b: 1, I: 1 }, { kind: 'I', a: 1, b: 2, I: 2 }, { kind: 'R', a: 2, b: 0, R: 1 }],
    };
    expect(solveCircuit(series)).toMatchObject({ ok: false, reason: 'conflict' });
  });
});

describe('Thévenin and Norton equivalents', () => {
  it('of a divider: Vth = V R2/(R1 + R2), Rth = R1 ∥ R2', () => {
    const eq = equivalentOf(dividerCircuit(12, 4e3, 12e3), 2, 0)!;
    expect(eq.Vth).toBeCloseTo(9, 10);
    expect(eq.Rth).toBeCloseTo(3e3, 6);
    expect(eq.In).toBeCloseTo(3e-3, 12);
  });
  it('of a current source in parallel with R: Vth = IN R, Rth = R', () => {
    const c: Circuit = { nodes: 2, elements: [{ kind: 'I', a: 0, b: 1, I: 2e-3 }, { kind: 'R', a: 1, b: 0, R: 5e3 }] };
    const eq = equivalentOf(c, 1, 0)!;
    expect(eq.Vth).toBeCloseTo(10, 10);
    expect(eq.Rth).toBeCloseTo(5e3, 6);
  });
  it('of a network with no sources: Vth = 0 and Rth by a test current', () => {
    const c: Circuit = { nodes: 3, elements: [{ kind: 'R', a: 1, b: 2, R: 6 }, { kind: 'R', a: 2, b: 0, R: 3 }, { kind: 'R', a: 1, b: 0, R: 9 }] };
    const eq = equivalentOf(c, 1, 0)!;
    expect(eq.Vth).toBe(0);
    expect(eq.Rth).toBeCloseTo(parallelR(9, 9), 10);
  });
  it('predicts the loaded voltage exactly: equivalent + load = the full network + load', () => {
    const base = dividerCircuit(12, 4e3, 12e3);
    const eq = equivalentOf(base, 2, 0)!;
    for (const RL of [100, 1e3, 3e3, 10e3, 1e6]) {
      const full = solved({ nodes: 3, elements: [...base.elements, { kind: 'R', a: 2, b: 0, R: RL }] });
      expect(loadPoint(eq.Vth, eq.Rth, RL).V).toBeCloseTo(full.V[2], 9);
    }
  });
  it('converts both ways between Thévenin and Norton', () => {
    expect(nortonOf(9, 3e3).In).toBeCloseTo(3e-3, 15);
    expect(theveninOf(3e-3, 3e3).Vth).toBeCloseTo(9, 12);
  });
});

describe('the load on a source', () => {
  const Vth = 9;
  const Rth = 3e3;
  it('sits on the terminal line V = Vth − I Rth', () => {
    for (const RL of [10, 1e3, 1e5]) {
      const p = loadPoint(Vth, Rth, RL);
      expect(p.V).toBeCloseTo(terminalLine(Vth, Rth, p.I), 12);
    }
  });
  it('limits: an open circuit reads Vth, a short draws Vth/Rth', () => {
    expect(loadPoint(Vth, Rth, Infinity).V).toBe(Vth);
    expect(loadPoint(Vth, Rth, 0).I).toBeCloseTo(Vth / Rth, 15);
  });
  it('delivers the most power at RL = Rth, Vth²/(4 Rth), at 50 % efficiency', () => {
    let best = { RL: 0, P: 0 };
    for (let k = 0; k <= 4000; k++) {
      const RL = 10 ** (1 + (k / 4000) * 5);
      const P = loadPoint(Vth, Rth, RL).P;
      if (P > best.P) best = { RL, P };
    }
    expect(best.RL / Rth).toBeCloseTo(1, 2);
    // a sampled maximum: the curve is flat at its top, so P agrees to second order in the RL step
    expect(best.P / maxPower(Vth, Rth)).toBeCloseTo(1, 6);
    expect(loadPoint(Vth, Rth, Rth).P).toBeCloseTo(maxPower(Vth, Rth), 15);
    expect(loadPoint(Vth, Rth, Rth).eta).toBeCloseTo(0.5, 15);
  });
  it('a load ten times Rth reads within 1/11 of the open-circuit voltage', () => {
    expect(loadingError(Rth, 10 * Rth)).toBeCloseTo(1 / 11, 15);
    expect(1 - loadPoint(Vth, Rth, 10 * Rth).V / Vth).toBeCloseTo(1 / 11, 12);
  });
});
