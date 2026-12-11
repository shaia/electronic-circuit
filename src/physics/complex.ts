/**
 * Complex arithmetic for AC circuits. Electrical engineering writes the imaginary unit j (i is
 * current); here the fields are re and im. Adapted from WaveLab's src/physics/phasors.ts.
 */

export interface Complex {
  re: number;
  im: number;
}

export const complex = (re: number, im = 0): Complex => ({ re, im });
export const cAdd = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
export const cSub = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im });
export const cMul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
export const cDiv = (a: Complex, b: Complex): Complex => {
  const d = b.re * b.re + b.im * b.im;
  if (d === 0) throw new Error('complex division by zero');
  return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
};
export const cInv = (a: Complex): Complex => cDiv({ re: 1, im: 0 }, a);
export const cAbs = (a: Complex): number => Math.hypot(a.re, a.im);
export const cArg = (a: Complex): number => Math.atan2(a.im, a.re);

/** Impedances in parallel: 1/Z = Σ 1/Zₖ. */
export const cParallel = (...zs: Complex[]): Complex => cInv(zs.reduce((s, z) => cAdd(s, cInv(z)), complex(0)));
