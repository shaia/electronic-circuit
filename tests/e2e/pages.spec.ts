/**
 * The platform pages around the lessons, in both languages: contents, practice, module test, my
 * path, formula sheet, glossary, summary, workbook and search. Each must be in its language, fit
 * the screen, link to its translation and run without console errors.
 */

import { expect, test, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { hydrated, overflow } from './helpers';

/** Every written module: its practice, test, summary and workbook pages. */
const MODULES = [1, 2, 3, 17];
const PAGES = [
  '',
  'me/',
  'formulas/',
  'glossary/',
  'search/',
  ...MODULES.flatMap((n) => [`practice/ch${n}/`, `test/ch${n}/`, `summary/ch${n}/`, `workbook/${n}-1/`]),
];

/** How many times `re` occurs across the files of `dir` (recursively): the counts the pages must show. */
const occurrences = (dir: string, re: RegExp): number =>
  readdirSync(dir, { withFileTypes: true }).reduce((n, e) => {
    const path = `${dir}/${e.name}`;
    if (e.isDirectory()) return n + occurrences(path, re);
    return /\.(ya?ml|mdx)$/.test(e.name) ? n + (readFileSync(path, 'utf8').match(re) ?? []).length : n;
  }, 0);

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
};

for (const lang of ['en', 'he'] as const) {
  test(`every platform page renders in ${lang}, fits the screen and links to its translation`, async ({ page }) => {
    test.slow();
    const errors = errorsOf(page);
    for (const p of PAGES) {
      await page.goto(`/${lang}/${p}`);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('html')).toHaveAttribute('dir', lang === 'he' ? 'rtl' : 'ltr');
      await expect(page.locator('.lang-switch')).toHaveAttribute('href', `/${lang === 'en' ? 'he' : 'en'}/${p}`);
      expect(await overflow(page), p).toBe(0);
    }
    expect(errors).toEqual([]);
  });

  test(`the contents page shows both tracks and written lessons in ${lang}`, async ({ page }) => {
    await page.goto(`/${lang}/`);
    await expect(page.locator('.track')).toHaveCount(2);
    await expect(page.locator('[data-lesson-id]')).toHaveCount(28);
    for (const id of ['1.1', '2.1', '3.1', '17.1']) await expect(page.locator(`[data-lesson-id="${id}"].written a`).first()).toBeVisible();
    await expect(page.locator('[data-lesson-id="4.1"].planned')).toBeVisible();
  });

  test(`the module 2 test runs and reports, in ${lang}`, async ({ page }) => {
    await page.goto(`/${lang}/test/ch2/?seed=7`);
    const intro = page.locator('[data-phase="intro"]');
    await hydrated(intro);
    await intro.locator('.btn.primary').click();
    const run = page.locator('[data-phase="running"]');
    await expect(run.locator('.test-q').first()).toBeVisible();
    await run.locator('.test-bar .btn.primary').click();
    await expect(page.locator('[data-testid="score"]')).toHaveText(/^0\/\d+$/);
  });

  for (const n of MODULES) {
    test(`the module ${n} workbook holds ten problems and two sourced challenges, linked from its lesson, in ${lang}`, async ({ page }) => {
      await page.goto(`/${lang}/lessons/${n}-1/`);
      await page.locator('.lesson-workbook a').click();
      await expect(page).toHaveURL(new RegExp(`/${lang}/workbook/${n}-1/$`));
      await expect(page.locator('[data-workbook-item]')).toHaveCount(12);
      await expect(page.locator('.wb-source a')).toHaveCount(2);
      const first = page.locator(`[data-workbook-item="W-${n}.1-01"]`);
      await first.locator('.wb-solution summary').click();
      await expect(first.locator('.sol-step').last()).toBeVisible();
    });
  }

  test(`a review problem's open part reveals its model solution and scores the rubric, in ${lang}`, async ({ page }) => {
    await page.goto(`/${lang}/practice/ch2/`);
    const part = page.locator('[data-qid="Q-2-bagrut-1"] .open-part').last();
    await part.scrollIntoViewIfNeeded();
    await hydrated(part);
    await part.locator('textarea').fill('Vth = …, Rth = …');
    await part.locator('.q-actions .btn.primary').click();
    await expect(part.locator('.open-steps li[data-kind="limit"]')).toBeVisible();
    for (const box of await part.locator('.open-rubric input').all()) await box.check();
    await part.locator('.q-actions .btn.primary').click();
    await expect(part.locator('.q-feedback.ok')).toBeVisible();
  });
}

test('the glossary lists every term in each language', async ({ page }) => {
  for (const lang of ['en', 'he']) {
    await page.goto(`/${lang}/glossary/`);
    await expect(page.locator('[data-term]')).toHaveCount(occurrences('src/content/glossary', /^- id:/gm));
  }
});

test('the formula sheet collects the lessons’ formula cards', async ({ page }) => {
  for (const lang of ['en', 'he']) {
    await page.goto(`/${lang}/formulas/`);
    await expect(page.locator('.formula-card')).toHaveCount(occurrences(`src/content/lessons/${lang}`, /<Formula\b/g));
  }
});

test('search finds the lessons in each language', async ({ page }) => {
  for (const [lang, q, slug] of [
    ['en', 'Thévenin', '2-1'],
    ['he', 'תבנן', '2-1'],
    ['en', 'decoupling', '17-1'],
  ] as const) {
    await page.goto(`/${lang}/search/`);
    const box = page.locator('#q');
    await expect(box).toBeEnabled({ timeout: 15_000 });
    await box.fill(q);
    await expect(page.locator(`.search-results a[href="/${lang}/lessons/${slug}/"]`)).toBeVisible();
  }
});
