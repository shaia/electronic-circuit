import { expect, test } from 'vitest';
import { bias, deviceCurrent, response } from '../../src/physics/nonlinear';

test('the positive operating point satisfies both laws over the slider range', () => {
  for (let vs = 1; vs <= 12; vs += 0.5) {
    for (let R = 0.5; R <= 4; R += 0.5) {
      const q = bias(vs, R);
      expect(q.v).toBeGreaterThan(0);
      expect(q.v + R * q.i).toBeCloseTo(vs, 10);
      expect(q.dc).toBeCloseTo(2 * q.r);
      const h = 1e-5;
      expect((bias(vs + h, R).v - bias(vs - h, R).v) / (2 * h)).toBeCloseTo(q.gain, 8);
    }
  }
});

test('lesson presets, including zero drive and the edge of the model', () => {
  expect(bias(6, 1)).toMatchObject({ v: 2, i: 4, r: 0.25, gain: 0.2 });
  expect(bias(6, 4).v).toBeCloseTo(1.1061, 4);
  expect(response(2, 0).distortion).toBe(0);
  expect(response(2, 2).exact(Math.PI)).toBe(0);
  expect(() => response(2, 2.1)).toThrow(RangeError);
});

test('waveform samples reproduce the predicted mean and harmonics', () => {
  for (const a of [0.08, 0.2, 1]) {
    const s = response(2, a);
    let mean = 0, first = 0, second = 0;
    for (let j = 0; j < 128; j++) {
      const x = 2 * Math.PI * j / 128;
      const y = s.exact(x);
      mean += y / 128;
      first += y * Math.cos(x) / 64;
      second += y * Math.cos(2 * x) / 64;
      expect(y - s.linear(x)).toBeCloseTo(deviceCurrent(a * Math.cos(x)), 10);
    }
    expect(mean).toBeCloseTo(s.mean, 10);
    expect(first).toBeCloseTo(s.fundamental, 10);
    expect(second).toBeCloseTo(s.second, 10);
    expect(second / first).toBeCloseTo(s.distortion, 10);
  }
});
