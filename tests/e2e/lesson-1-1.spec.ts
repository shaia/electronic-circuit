import { expect, test } from '@playwright/test';
import { freezeSteps, hydrated, inked, overflow } from './helpers';

for (const lang of ['en', 'he']) {
  test(`lesson 1.1 current and voltage readings in ${lang}`, async ({ page }) => {
    await page.goto(`/${lang}/lessons/1-1/`);
    const figure = page.locator('#fig-1-1a');
    const canvas = figure.locator('canvas');
    await canvas.scrollIntoViewIfNeeded();
    await hydrated(canvas);
    await expect.poll(() => inked(canvas)).toBeGreaterThan(0);
    const values = figure.locator('.gas-readout b.q');
    const open = ['8 V', '2 mA', '2 mA', '0 mA'];
    for (const [step, expected] of [
      ['gap', open],
      ['equal', ['6 V', '3 mA', '1.5 mA', '1.5 mA']],
      ['split', ['4.8 V', '3.6 mA', '1.2 mA', '2.4 mA']],
    ] as const) {
      await page.locator('#' + step).evaluate(el => (el as HTMLElement).click());
      await expect(values).toHaveText([...expected]);
    }
    await freezeSteps(page);
    await figure.locator('.toggle').click();
    await expect(values).toHaveText(open);
    expect(await overflow(page)).toBe(0);
  });
}
