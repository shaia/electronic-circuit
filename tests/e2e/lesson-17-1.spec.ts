/**
 * Lesson 17.1 (Real passives and decoupling) in both languages: both live figures draw, every step
 * runs, nothing scrolls sideways, and the readouts match the numbers the lesson states: a 100 nF part
 * self-resonates at 22.5 MHz, a 10 μF part at 1.78 MHz with 0.503 Ω at 100 MHz; the default bank
 * peaks at 0.354 Ω, 0.204 Ω with 0.2 nH mounting, and at 3.3 V the bulk part keeps 3.65 μF and the
 * bank reaches 0.378 Ω.
 */

import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { freezeSteps, hydrated, inked, overflow, progress, walkSteps } from './helpers';

const LANGS = [
  { lang: 'en', dir: 'ltr', other: 'he', commit: 'This is my prediction' },
  { lang: 'he', dir: 'rtl', other: 'en', commit: 'זה החיזוי שלי' },
] as const;

const URL = (lang: string) => `/${lang}/lessons/17-1/`;
const STEPS = (readFileSync('src/content/lessons/en/ch17/17-1-decoupling.mdx', 'utf8').match(/<Step\b/g) ?? []).length;

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
};

const setByStep = async (page: Page, fig: string, step: string) => {
  const figure = page.locator(fig);
  await figure.scrollIntoViewIfNeeded();
  await hydrated(figure.locator('canvas'));
  await page.locator(step).click();
  await freezeSteps(page);
  await figure.locator('canvas').scrollIntoViewIfNeeded();
  return figure;
};

/** SI prefixes of src/sims/core/format.ts eng(). */
const PREFIX: Record<string, number> = { p: 1e-12, n: 1e-9, μ: 1e-6, m: 1e-3, '': 1, k: 1e3, M: 1e6, G: 1e9 };

/** "354 mΩ" → 0.354, "22.5 MHz" → 2.25e7, "10 μF" → 1e-5; NaN for a readout that is not a value. */
const valueOf = (text: string) => {
  const m = text.replace('−', '-').trim().match(/^(-?[\d.]+)\s*([pnμmkMG]?)(?:Ω|Hz|F|H)$/);
  return m ? Number(m[1]) * PREFIX[m[2]] : Number.NaN;
};

const readouts = async (fig: Locator) => (await fig.locator('.gas-readout b.q').allTextContents()).map(valueOf);

for (const L of LANGS) {
  test.describe(`lesson 17.1 (${L.lang})`, () => {
    test('is in its language and direction, and links to its translation', async ({ page }) => {
      await page.goto(URL(L.lang));
      await expect(page.locator('html')).toHaveAttribute('lang', L.lang);
      await expect(page.locator('html')).toHaveAttribute('dir', L.dir);
      await expect(page.locator('.lang-switch')).toHaveAttribute('href', URL(L.other));
    });

    test('both figures draw, every step runs, and nothing scrolls sideways', async ({ page }) => {
      const errors = errorsOf(page);
      await page.goto(URL(L.lang));
      for (const fig of ['#fig-17-1a', '#fig-17-1b']) {
        const canvas = page.locator(`${fig} canvas`).first();
        await canvas.scrollIntoViewIfNeeded();
        await hydrated(canvas);
        await expect.poll(() => inked(canvas)).toBeGreaterThan(200);
      }
      expect(await walkSteps(page)).toBe(STEPS);
      expect(await overflow(page)).toBe(0);
      expect(errors).toEqual([]);
    });

    test('one capacitor: 100 nF resonates at 22.5 MHz; 10 μF at 1.78 MHz and is worse at 100 MHz', async ({ page }) => {
      await page.goto(URL(L.lang));
      const one = await readouts(await setByStep(page, '#fig-17-1a', '#one-cap'));
      // [C, f_SR, |Z(1 MHz)|, |Z(100 MHz)|]
      expect(one[1] / 1e6).toBeCloseTo(22.5, 1);
      expect(one[2]).toBeCloseTo(1.59, 2);
      expect(one[3]).toBeCloseTo(0.299, 2);

      await page.goto(URL(L.lang));
      const big = await readouts(await setByStep(page, '#fig-17-1a', '#bigger-c'));
      expect(big[1] / 1e6).toBeCloseTo(1.78, 2);
      expect(big[3]).toBeCloseTo(0.503, 2);
      expect(big[3]).toBeGreaterThan(one[3]);
    });

    test('the bank: 0.354 Ω as drawn, 0.204 Ω with tight mounting, 0.378 Ω at 3.3 V with 3.65 μF of bulk', async ({ page }) => {
      await page.goto(URL(L.lang));
      // [C_bulk, count × C_small (not a value), max |Z|]
      const drawn = await readouts(await setByStep(page, '#fig-17-1b', '#bank-default'));
      expect(drawn[2]).toBeCloseTo(0.354, 2);

      await page.goto(URL(L.lang));
      const tight = await readouts(await setByStep(page, '#fig-17-1b', '#mounting'));
      expect(tight[2]).toBeCloseTo(0.204, 2);

      await page.goto(URL(L.lang));
      const biased = await readouts(await setByStep(page, '#fig-17-1b', '#dc-bias'));
      expect(biased[0] * 1e6).toBeCloseTo(3.65, 1);
      expect(biased[2]).toBeCloseTo(0.378, 2);
    });

    test('a prediction opens its flap and comes back in the summary', async ({ page }) => {
      await page.goto(URL(L.lang));
      const predict = page.locator('[data-predict-id="pred-17-1"]');
      await predict.scrollIntoViewIfNeeded();
      await hydrated(predict);
      await predict.locator('.q-choice').nth(0).click();
      await predict.getByRole('button', { name: L.commit }).click();
      await expect(predict).toHaveClass(/is-open/);
      expect((await progress(page)).predictions['pred-17-1'].choice).toBe('0');
      await page.locator('.revisit').scrollIntoViewIfNeeded();
      await expect(page.locator('.revisit')).toBeVisible();
    });
  });
}

test('the two languages render lesson 17.1 the same, part for part', async ({ page }) => {
  const shape = async (lang: string) => {
    await page.goto(URL(lang));
    return page.evaluate(() => ({
      blocks: [...document.querySelectorAll('[data-block]')].map((b) => (b as HTMLElement).dataset.block),
      steps: [...document.querySelectorAll<HTMLElement>('[data-step]')].map((s) => s.dataset.state),
      display: document.querySelectorAll('.katex-display').length,
      questions: [...document.querySelectorAll<HTMLElement>('[data-qid]')].map((q) => q.dataset.qid),
      figures: [...document.querySelectorAll('figure.fig')].map((f) => f.id),
      terms: document.querySelectorAll('.term').length,
    }));
  };
  expect(await shape('he')).toEqual(await shape('en'));
});
