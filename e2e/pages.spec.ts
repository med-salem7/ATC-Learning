import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { loadContent } from '../apps/backend/src/content/load.js';
import { expect, test } from './student.js';

const { lessons, quizzes } = loadContent('content');

async function expectSound(page: Page, path: string): Promise<void> {
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('Chargement…')).toHaveCount(0);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect
    .soft(
      violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`),
      `accessibility of ${path}`,
    )
    .toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect.soft(overflow, `horizontal overflow of ${path}`).toBe(0);
}

test('public pages are accessible and fit the screen', async ({ page }) => {
  for (const path of [
    '/',
    '/connexion',
    '/inscription',
    '/mot-de-passe-oublie',
    '/verification-email',
    `/reinitialisation#token=${'a'.repeat(43)}`,
    '/inconnue',
  ]) {
    await page.goto('about:blank');
    await page.goto(path);
    await expectSound(page, path);
  }
});

test('student pages are accessible and fit the screen', async ({ page, student }) => {
  expect(student.email).toBeTruthy();
  const quiz = quizzes[0];
  for (const path of [
    '/tableau-de-bord',
    `/matieres/1/${quiz?.subject}`,
    '/lecons',
    '/documentation-tunisienne',
    '/matieres/0/aip-gen',
    '/signets',
    '/quiz',
    '/compte',
  ]) {
    await page.goto(path);
    await expectSound(page, path);
  }
  await page.goto(`/matieres/1/${quiz?.subject}`);
  await page.getByRole('button', { name: 'Commencer le quiz' }).first().click();
  await expect(page).toHaveURL(/\/quiz\/./);
  await expectSound(page, 'quiz');
  await page.getByRole('button', { name: 'Terminer', exact: true }).click();
  await page.getByRole('button', { name: 'Terminer et voir mon résultat' }).click();
  await expect(page.getByRole('heading', { name: 'Corrections' })).toBeVisible();
  await expectSound(page, 'quiz result');
});

// Four parts, so that they can run at the same time.
const PARTS = 4;
for (let part = 0; part < PARTS; part += 1) {
  test(`every lesson is accessible and fits the screen (${part + 1}/${PARTS})`, async ({
    page,
    student,
  }) => {
    test.setTimeout(60_000);
    expect(student.email).toBeTruthy();
    for (const { slug } of lessons.filter((_, index) => index % PARTS === part)) {
      await page.goto(`/lecons/${slug}`);
      await expectSound(page, slug);
    }
  });
}
