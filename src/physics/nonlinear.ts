/**
 * Memoryless teaching element i = k v², v ≥ 0. The model uses volts,
 * milliamps and kilohms throughout, so k = 1 mA/V². No reverse branch,
 * capacitance or temperature dependence. The source must be positive.
 */
const k = 1;
export const deviceCurrent = (v: number) => k * v * v;

export function bias(source: number, resistance: number) {
  // Positive root of k R v² + v − Vs = 0, rationalized for small R.
  const v = 2 * source / (1 + Math.sqrt(1 + 4 * k * resistance * source));
  const i = deviceCurrent(v);
  const g = 2 * k * v;
  return { v, i, g, r: 1 / g, dc: v / i, gain: 1 / (1 + resistance * g) };
}

/** Peak amplitude is imposed at the device terminals, not at the supply. */
export function response(v: number, amplitude: number) {
  if (amplitude < 0 || amplitude > v) throw new RangeError('Expected 0 ≤ amplitude ≤ bias voltage');
  const fundamental = 2 * k * v * amplitude;
  const second = k * amplitude ** 2 / 2;
  return {
    exact: (phase: number) => deviceCurrent(v + amplitude * Math.cos(phase)),
    linear: (phase: number) => deviceCurrent(v) + fundamental * Math.cos(phase),
    fundamental, second, mean: deviceCurrent(v) + second,
    distortion: amplitude / (4 * v),
  };
}
