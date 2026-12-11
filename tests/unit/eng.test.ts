import { describe, expect, it } from 'vitest';
import { eng } from '~/sims/core/format';

describe('engineering notation', () => {
  it('picks the prefix that leaves 1 to 999', () => {
    expect(eng(4.7e-6, 'F')).toBe('4.7 μF');
    expect(eng(3000, 'Ω')).toBe('3 kΩ');
    expect(eng(0.0125, 'Ω')).toBe('12.5 mΩ');
    expect(eng(15.9e6, 'Hz')).toBe('15.9 MHz');
    expect(eng(100e-9, 'F')).toBe('100 nF');
    expect(eng(12, 'V')).toBe('12 V');
  });
  it('rounds before choosing the prefix, and writes a true minus', () => {
    expect(eng(999.7, 'Ω')).toBe('1 kΩ');
    expect(eng(-2.5e-3, 'A')).toBe('−2.5 mA');
    expect(eng(0, 'W')).toBe('0 W');
    expect(eng(Infinity, 'Ω')).toBe('∞ Ω');
  });
});
