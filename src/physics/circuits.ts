/**
 * Linear resistive networks: series and parallel, the voltage divider, a nodal solver for any
 * network of resistors and sources, the Thévenin and Norton equivalents of a two-terminal port,
 * and the operating point of a load on it. Module 2, lesson 2.1.
 *
 * The solver is ported from emlab (src/physics/circuits.ts), with independent current sources
 * added, since Norton equivalents and nodal analysis need them.
 *
 * MODEL SPECIFICATION
 * - System: lumped elements joined at numbered nodes: resistors, ideal wires, open gaps, voltage
 *   sources with an EMF and a series resistance r ≥ 0 (r = 0 is an ideal source), and ideal
 *   current sources.
 * - Dynamics: DC steady state by modified nodal analysis: Kirchhoff's current law at every node,
 *   with each element's law (V = IR for a resistor, V₊ − V₋ = ε − Ir for a voltage source, a fixed
 *   current for a current source).
 * - Boundary: potentials are defined up to a constant in each conducting piece; the solver sets the
 *   lowest-numbered node of each piece to 0 V, so node 0 is the ground (reference) node.
 * - Ignored: wire resistance, inductance and capacitance, temperature dependence of resistors.
 * - Valid when: every element is linear and time-invariant, and signals change slowly next to the
 *   circuit's own time constants (DC or quasi-static).
 * - Failure modes: an ideal voltage source shorted by ideal wire has no finite solution and returns
 *   { ok: false, reason: 'short' }; a loop of ideal voltage sources, or an ideal current source with
 *   no conducting path (a cut set of current sources), makes the equations singular and returns
 *   reason 'conflict'.
 */

/* ------------------------------------------------------------ series, parallel, divider */

/** Equivalent resistance in series, R = R₁ + R₂ + … [Ω]. */
export const seriesR = (...rs: number[]): number => rs.reduce((a, r) => a + r, 0);

/** Equivalent resistance in parallel, 1/R = 1/R₁ + 1/R₂ + … [Ω]. An open (∞) branch adds nothing. */
export const parallelR = (...rs: number[]): number => 1 / rs.reduce((a, r) => a + (Number.isFinite(r) ? 1 / r : 0), 0);

/** Unloaded voltage divider: the voltage across R2 of V → R1 → R2 → ground, V·R2/(R1 + R2) [V]. */
export const divider = (V: number, R1: number, R2: number): number => (V * R2) / (R1 + R2);

/* ------------------------------------------------------------ the operating point of a load */

export interface Equivalent {
  /** open-circuit (Thévenin) voltage [V] */
  Vth: number;
  /** Thévenin (= Norton) resistance [Ω]; Infinity for an ideal current-source port */
  Rth: number;
  /** short-circuit (Norton) current [A]; Infinity for an ideal voltage-source port */
  In: number;
}

/** Norton from Thévenin: IN = Vth / Rth. */
export const nortonOf = (Vth: number, Rth: number): Equivalent => ({ Vth, Rth, In: Vth / Rth });

/** Thévenin from Norton: Vth = IN · Rth. */
export const theveninOf = (In: number, Rth: number): Equivalent => ({ Vth: In * Rth, Rth, In });

export interface LoadPoint {
  /** voltage across the load [V] */
  V: number;
  /** current through the load [A] */
  I: number;
  /** power delivered to the load [W] */
  P: number;
  /** power dissipated inside the source resistance [W] */
  Pint: number;
  /** efficiency: the load's share of the power the source produces, RL / (RL + Rth) */
  eta: number;
}

/** A load RL on a Thévenin source (Vth, Rth). RL = Infinity is an open circuit, 0 a short. */
export function loadPoint(Vth: number, Rth: number, RL: number): LoadPoint {
  if (!Number.isFinite(RL)) return { V: Vth, I: 0, P: 0, Pint: 0, eta: 1 };
  const I = Vth / (Rth + RL);
  const V = I * RL;
  return { V, I, P: V * I, Pint: I * I * Rth, eta: Rth + RL > 0 ? RL / (Rth + RL) : 0 };
}

/** The source's terminal line: the voltage it holds while delivering I, V = Vth − I·Rth [V]. */
export const terminalLine = (Vth: number, Rth: number, I: number): number => Vth - I * Rth;

/** The largest power a source can deliver, Vth² / (4 Rth), at RL = Rth [W]. */
export const maxPower = (Vth: number, Rth: number): number => (Vth * Vth) / (4 * Rth);

/** Loading error: how far below the open-circuit voltage the loaded voltage falls, Rth / (Rth + RL). */
export const loadingError = (Rth: number, RL: number): number => Rth / (Rth + RL);

/* ================================================================ the network solver */

export type Element =
  | { kind: 'R'; a: number; b: number; R: number }
  /** an ideal wire: also a closed switch and an ideal ammeter */
  | { kind: 'wire'; a: number; b: number }
  /** no connection: an open switch, an ideal voltmeter */
  | { kind: 'open'; a: number; b: number }
  /** a voltage source: a is the − terminal, b the + terminal; r is its series resistance */
  | { kind: 'V'; a: number; b: number; emf: number; r: number }
  /** an ideal current source pushing I from a to b through itself (out of b into the circuit) */
  | { kind: 'I'; a: number; b: number; I: number };

export interface Circuit {
  /** node count; elements refer to nodes 0 … nodes − 1; node 0 is ground */
  nodes: number;
  elements: Element[];
}

export type Solution =
  | {
      ok: true;
      /** potential of every node [V] */
      V: number[];
      /** current through each element from a to b [A] (a voltage source: from − to + inside it) */
      I: number[];
    }
  | { ok: false; reason: 'short' | 'conflict'; element?: number };

function makeSets(n: number) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const join = (i: number, j: number) => {
    const a = find(i);
    const b = find(j);
    if (a !== b) parent[Math.max(a, b)] = Math.min(a, b);
  };
  return { find, join };
}

/** Solve A·x = b in place by Gaussian elimination with partial pivoting; null when singular. */
export function gauss(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  if (n === 0) return [];
  let scale = 0;
  for (const row of A) for (const v of row) scale = Math.max(scale, Math.abs(v));
  if (scale === 0) return null;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-12 * scale) return null;
    [A[c], A[p]] = [A[p], A[c]];
    [b[c], b[p]] = [b[p], b[c]];
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c];
      if (f === 0) continue;
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r];
    for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k];
    x[r] = s / A[r][r];
  }
  return x;
}

/**
 * Potentials and currents of a network. Ideal wires first merge their nodes into one; the merged
 * network is solved by modified nodal analysis (unknowns: node potentials, and the current of each
 * ideal voltage source); then the current in each wire follows from KCL at its ends. Wires that form
 * a loop share the current equally, the limit of equal small resistances.
 */
export function solveCircuit(c: Circuit): Solution {
  const { nodes, elements } = c;
  const wires = makeSets(nodes);
  elements.forEach((e) => {
    if (e.kind === 'wire') wires.join(e.a, e.b);
  });
  const sup = Array.from({ length: nodes }, (_, i) => wires.find(i));

  for (let k = 0; k < elements.length; k++) {
    const e = elements[k];
    if (e.kind === 'V' && e.r === 0 && sup[e.a] === sup[e.b]) return { ok: false, reason: 'short', element: k };
  }

  // conducting pieces of the merged network; each gets one reference node at 0 V. A current source
  // joins its ends into one piece too: otherwise its current would have nowhere to return.
  const pieces = makeSets(nodes);
  elements.forEach((e) => {
    if (e.kind === 'R' || e.kind === 'V' || e.kind === 'I') pieces.join(sup[e.a], sup[e.b]);
  });
  const isRef = (s: number) => pieces.find(s) === s;
  const unknown = new Map<number, number>();
  for (let i = 0; i < nodes; i++) if (sup[i] === i && !isRef(i)) unknown.set(i, unknown.size);
  const ideal = elements.flatMap((e, k) => (e.kind === 'V' && e.r === 0 ? [k] : []));
  const n = unknown.size + ideal.length;
  const A = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const rhs = new Array<number>(n).fill(0);
  const row = (node: number) => unknown.get(sup[node]);

  /** a conductance g between a and b, with a source current j pushed from a to b through it */
  const stamp = (a: number, b: number, g: number, j: number) => {
    const ia = row(a);
    const ib = row(b);
    if (ia !== undefined) {
      A[ia][ia] += g;
      if (ib !== undefined) A[ia][ib] -= g;
      rhs[ia] -= j;
    }
    if (ib !== undefined) {
      A[ib][ib] += g;
      if (ia !== undefined) A[ib][ia] -= g;
      rhs[ib] += j;
    }
  };
  elements.forEach((e) => {
    if (e.kind === 'R') stamp(e.a, e.b, 1 / e.R, 0);
    else if (e.kind === 'V' && e.r > 0) stamp(e.a, e.b, 1 / e.r, e.emf / e.r);
    else if (e.kind === 'I') stamp(e.a, e.b, 0, e.I);
  });
  ideal.forEach((k, m) => {
    const e = elements[k] as Extract<Element, { kind: 'V' }>;
    const col = unknown.size + m;
    const ia = row(e.a);
    const ib = row(e.b);
    // the source's current J flows from a to b inside it: it leaves node a, enters node b
    if (ia !== undefined) A[ia][col] += 1;
    if (ib !== undefined) A[ib][col] -= 1;
    // V_b − V_a = ε
    if (ib !== undefined) A[col][ib] += 1;
    if (ia !== undefined) A[col][ia] -= 1;
    rhs[col] = e.emf;
  });

  const x = gauss(A, rhs);
  if (!x) return { ok: false, reason: 'conflict' };
  const V = Array.from({ length: nodes }, (_, i) => {
    const r = row(i);
    return r === undefined ? 0 : x[r];
  });

  const I = elements.map((e, k) => {
    switch (e.kind) {
      case 'R':
        return (V[e.a] - V[e.b]) / e.R;
      case 'V':
        return e.r === 0 ? x[unknown.size + ideal.indexOf(k)] : (e.emf - (V[e.b] - V[e.a])) / e.r;
      case 'I':
        return e.I;
      default:
        return 0;
    }
  });

  // KCL must hold at every node that is not a reference: a current source with no return path
  // leaves its current stranded, which the reference nodes would silently absorb
  const residual = new Array<number>(nodes).fill(0);
  elements.forEach((e, k) => {
    if (e.kind === 'wire') return;
    residual[sup[e.a]] -= I[k];
    residual[sup[e.b]] += I[k];
  });
  const scale = Math.max(1e-12, ...I.map(Math.abs));
  for (let i = 0; i < nodes; i++) if (sup[i] === i && isRef(i) && Math.abs(residual[i]) > 1e-9 * scale) return { ok: false, reason: 'conflict' };

  // wire currents: inside each merged node, solve L·ψ = injection with unit conductances
  const inj = new Array<number>(nodes).fill(0);
  elements.forEach((e, k) => {
    if (e.kind === 'wire') return;
    inj[e.a] -= I[k];
    inj[e.b] += I[k];
  });
  const groups = new Map<number, number[]>();
  for (let i = 0; i < nodes; i++) {
    const g = groups.get(sup[i]) ?? [];
    g.push(i);
    groups.set(sup[i], g);
  }
  const wireIdx = elements.flatMap((e, k) => (e.kind === 'wire' && e.a !== e.b ? [k] : []));
  for (const members of groups.values()) {
    if (members.length < 2) continue;
    const local = new Map(members.map((m, i) => [m, i]));
    const m = members.length - 1;
    const L = Array.from({ length: m }, () => new Array<number>(m).fill(0));
    const q = members.slice(1).map((node) => inj[node]);
    for (const k of wireIdx) {
      const e = elements[k];
      if (!local.has(e.a)) continue;
      const ia = local.get(e.a)! - 1;
      const ib = local.get(e.b)! - 1;
      if (ia >= 0) L[ia][ia] += 1;
      if (ib >= 0) L[ib][ib] += 1;
      if (ia >= 0 && ib >= 0) {
        L[ia][ib] -= 1;
        L[ib][ia] -= 1;
      }
    }
    const psi = gauss(L, q);
    if (!psi) continue;
    const at = (node: number) => {
      const i = local.get(node)! - 1;
      return i < 0 ? 0 : psi[i];
    };
    for (const k of wireIdx) {
      const e = elements[k];
      if (local.has(e.a)) I[k] = at(e.a) - at(e.b);
    }
  }
  return { ok: true, V, I };
}

/** Power absorbed by each element [W]; a source that delivers energy has a negative value. */
export function elementPowers(c: Circuit, s: Extract<Solution, { ok: true }>): number[] {
  return c.elements.map((e, k) => (s.V[e.a] - s.V[e.b]) * s.I[k]);
}

/**
 * The Thévenin/Norton equivalent of the network seen between terminals `plus` and `minus`:
 * Vth = V(plus) − V(minus) with the terminals open, IN = the current through an ideal wire joining
 * them (from plus to minus outside the network), and Rth = Vth / IN. When both vanish (a network
 * with no sources inside), Rth is found by driving the port with a 1 A test current instead.
 */
export function equivalentOf(c: Circuit, plus: number, minus: number): Equivalent | null {
  const open = solveCircuit(c);
  if (!open.ok) return null;
  const Vth = open.V[plus] - open.V[minus];
  const shorted: Circuit = { nodes: c.nodes, elements: [...c.elements, { kind: 'wire', a: plus, b: minus }] };
  const sc = solveCircuit(shorted);
  const In = sc.ok ? sc.I[c.elements.length] : Infinity;
  if (Math.abs(Vth) > 1e-12 && Number.isFinite(In) && Math.abs(In) > 1e-15) return { Vth, Rth: Vth / In, In };
  // no net source: push 1 A into plus, out of minus, with the network's own sources zeroed
  const dead: Circuit = {
    nodes: c.nodes,
    elements: [
      ...c.elements.map((e): Element => (e.kind === 'V' ? (e.r === 0 ? { kind: 'wire', a: e.a, b: e.b } : { kind: 'R', a: e.a, b: e.b, R: e.r }) : e.kind === 'I' ? { kind: 'open', a: e.a, b: e.b } : e)),
      { kind: 'I', a: minus, b: plus, I: 1 },
    ],
  };
  const t = solveCircuit(dead);
  const Rth = t.ok ? t.V[plus] - t.V[minus] : Infinity;
  return { Vth, Rth, In: Rth === 0 ? Infinity : Vth / Rth };
}
