import { expect, test } from '@playwright/test';
import { hydrated, inked, overflow } from './helpers';

for (const lang of ['en', 'he']) {
  test(`lesson 3.1 finds Q and measures distortion in ${lang}`, async ({ page }) => {
    await page.goto(`/${lang}/lessons/3-1/`);
    const bias = page.locator('#fig-3-1a');
    const signal = page.locator('#fig-3-1b');
    const selectStep = async (id: string) =>
      page.locator('[data-step="' + id + '"]').evaluate(el => (el as HTMLElement).click());
    const values = bias.locator('.gas-readout b.q');
    const wave = signal.locator('.gas-readout b.q');
    const canvas = bias.locator('canvas');
    await canvas.scrollIntoViewIfNeeded();
    await hydrated(canvas);
    await expect.poll(() => inked(canvas)).toBeGreaterThan(0);
    await selectStep('nominal');
    await expect(values).toHaveText(['2 V', '4 mA', '500 Ω', '250 Ω']);
    await selectStep('low');
    await expect(values).toHaveText(['1 V', '1 mA', '1000 Ω', '500 Ω']);
    await selectStep('chord');
    await expect(bias.locator('.toggle')).toHaveAttribute('aria-pressed', 'true');
    await selectStep('rotate');
    await expect(values.first()).toHaveText('1.1061 V');

    const trace = signal.locator('canvas');
    await trace.scrollIntoViewIfNeeded();
    await hydrated(trace);
    await expect.poll(() => inked(trace)).toBeGreaterThan(0);
    await selectStep('small');
    await expect(wave).toHaveText(['0.8 mA', '0.02 mA', '4.02 mA', '2.5 %']);
    await selectStep('large');
    await expect(wave).toHaveText(['4 mA', '0.5 mA', '4.5 mA', '12.5 %']);
    await selectStep('one-percent');
    await expect(wave).toHaveText(['0.32 mA', '0.0032 mA', '4.0032 mA', '1 %']);
    expect(await overflow(page)).toBe(0);
  });
}
