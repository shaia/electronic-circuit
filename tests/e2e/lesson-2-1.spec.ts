/**
 * Lesson 2.1 (nodal analysis, Thévenin equivalents and loading) in both languages: both live figures
 * draw, every step runs, and the readouts match the numbers the text states: the 12 V / 4 kΩ / 12 kΩ
 * divider is 9 V behind 3 kΩ (3 mA Norton), a 3 kΩ load gets 4.5 V and 6.75 mW at η = 50 %, and the
 * battery-sense divider (4.2 V, 1 MΩ / 330 kΩ) reads 835 mV into 1 MΩ.
 */

import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { freezeSteps, hydrated, inked, overflow, progress, walkSteps } from './helpers';

const LANGS = [
  { lang: 'en', dir: 'ltr', other: 'he', commit: 'This is my prediction' },
  { lang: 'he', dir: 'rtl', other: 'en', commit: 'זה החיזוי שלי' },
] as const;

const STEPS = (readFileSync('src/content/lessons/en/ch2/2-1-thevenin.mdx', 'utf8').match(/<Step\b/g) ?? []).length;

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

const PREFIX: Record<string, number> = { p: 1e-12, n: 1e-9, μ: 1e-6, m: 1e-3, k: 1e3, M: 1e6, G: 1e9 };

/** "6.92 V" → 6.92, "3 kΩ" → 3000, "692 μA" → 6.92e-4, "50.0 %" → 50: the readouts in SI base units. */
const valueOf = (text: string) => {
  const m = text.replace('−', '-').trim().match(/^(-?[\d.,]+)\s*([pnμmkMG]?)(Ω|V|A|W|%)?$/);
  if (!m) return NaN;
  return Number(m[1].replace(/,/g, '')) * (m[3] === '%' || !m[2] ? 1 : PREFIX[m[2]]);
};

/** The six readouts in order: Vth, Rth, IN, V, P, η (%). */
const readouts = async (fig: Locator) => (await fig.locator('.gas-readout b.q').allTextContents()).map(valueOf);

for (const L of LANGS) {
  test.describe(`lesson 2.1 (${L.lang})`, () => {
    test('is in its language and direction, and links to its translation', async ({ page }) => {
      await page.goto(`/${L.lang}/lessons/2-1/`);
      await expect(page.locator('html')).toHaveAttribute('lang', L.lang);
      await expect(page.locator('html')).toHaveAttribute('dir', L.dir);
      await expect(page.locator('.lang-switch')).toHaveAttribute('href', `/${L.other}/lessons/2-1/`);
    });

    test('both figures draw, every step runs, and nothing scrolls sideways', async ({ page }) => {
      const errors = errorsOf(page);
      await page.goto(`/${L.lang}/lessons/2-1/`);
      for (const fig of ['#fig-2-1a', '#fig-2-1b']) {
        const canvas = page.locator(`${fig} canvas`).first();
        await canvas.scrollIntoViewIfNeeded();
        await hydrated(canvas);
        await expect.poll(() => inked(canvas)).toBeGreaterThan(200);
      }
      expect(await walkSteps(page)).toBe(STEPS);
      expect(await overflow(page)).toBe(0);
      expect(errors).toEqual([]);
    });

    test('the divider is 9 V behind 3 kΩ, and a 3 kΩ load gets 4.5 V', async ({ page }) => {
      await page.goto(`/${L.lang}/lessons/2-1/`);
      const fig = await setByStep(page, '#fig-2-1a', '#half-voltage');
      const [Vth, Rth, In, V, P, eta] = await readouts(fig);
      expect(Vth).toBeCloseTo(9, 2);
      expect(Rth).toBeCloseTo(3000, -1);
      expect(In * 1e3).toBeCloseTo(3, 2);
      expect(V).toBeCloseTo(4.5, 2);
      expect(P * 1e3).toBeCloseTo(6.75, 2);
      expect(eta).toBeCloseTo(50, 0);
    });

    test('the battery-sense divider reads 835 mV into 1 MΩ, behind 248 kΩ', async ({ page }) => {
      await page.goto(`/${L.lang}/lessons/2-1/`);
      const fig = await setByStep(page, '#fig-2-1a', '#battery-sense');
      const [Vth, Rth, , V] = await readouts(fig);
      expect(Vth).toBeCloseTo(1.04, 2);
      expect(Rth / 1e3).toBeCloseTo(248, 0);
      expect(V * 1e3).toBeCloseTo(835, 0);
    });

    test('the power view peaks at 6.75 mW with η = 50 %, and ten times Rth gives 90.9 %', async ({ page }) => {
      await page.goto(`/${L.lang}/lessons/2-1/`);
      const fig = await setByStep(page, '#fig-2-1b', '#max-power');
      const [, , , , P, eta] = await readouts(fig);
      expect(P * 1e3).toBeCloseTo(6.75, 2);
      expect(eta).toBeCloseTo(50, 0);

      await page.goto(`/${L.lang}/lessons/2-1/`);
      const fig2 = await setByStep(page, '#fig-2-1b', '#ten-times');
      const r = await readouts(fig2);
      expect(r[3]).toBeCloseTo(8.18, 2);
      expect(r[5]).toBeCloseTo(90.9, 1);
    });

    test('a prediction opens its flap and comes back in the summary', async ({ page }) => {
      await page.goto(`/${L.lang}/lessons/2-1/`);
      const predict = page.locator('[data-predict-id="pred-2-1"]');
      await predict.scrollIntoViewIfNeeded();
      await hydrated(predict);
      await predict.locator('.q-choice').nth(0).click();
      await predict.getByRole('button', { name: L.commit }).click();
      await expect(predict).toHaveClass(/is-open/);
      expect((await progress(page)).predictions['pred-2-1'].choice).toBe('0');
      await page.locator('.revisit').scrollIntoViewIfNeeded();
      await expect(page.locator('.revisit')).toBeVisible();
    });
  });
}

test('the two languages render lesson 2.1 the same, part for part', async ({ page }) => {
  const shape = async (lang: string) => {
    await page.goto(`/${lang}/lessons/2-1/`);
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
