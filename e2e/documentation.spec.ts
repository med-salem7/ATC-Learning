import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { loadContent } from '../apps/backend/src/content/load.js';
import { expect, openMenuItem, test } from './student.js';

const { quizzes } = loadContent('content');

async function openTool(page: Page, slug: string) {
  await page.goto(`/lecons/${slug}`);
  const figure = page.locator('figure');
  await figure.scrollIntoViewIfNeeded();
  return figure;
}

test('the module leads from the menu to a lesson and back', async ({ page, student }) => {
  expect(student.email).toBeTruthy();
  await page.goto('/tableau-de-bord');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await openMenuItem(page, 'Documentation');
  const title = 'Documentation aéronautique tunisienne';
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeFocused();
  await expect(page.locator('.strip')).toHaveCount(6);

  // No part of the Tunisian AIP is presented as checked; only two public websites are.
  const national = page.locator('section', {
    has: page.getByRole('heading', { level: 3, name: 'Tunisie' }),
  });
  const rows = national.last().getByRole('listitem');
  await expect(rows).toHaveCount(9);
  await expect(national.last().getByText('Non vérifié')).toHaveCount(7);
  await expect(national.last().getByRole('link')).toHaveCount(2);

  await page.getByRole('link', { name: 'AIRAC', exact: true }).click();
  await expect(page).toHaveURL('/matieres/0/aip-airac');
  await page.getByRole('link', { name: 'Le cycle AIRAC' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Le cycle AIRAC' })).toBeVisible();
  // The dashboard still opens on a real year after a lesson of the module.
  await page.getByRole('button', { name: 'Marquer comme terminée' }).click();
  await openMenuItem(page, 'Tableau de bord');
  await expect(page.getByRole('link', { name: /Première année/ })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await page.goto('/matieres/0/aip-airac');
  await page.getByRole('main').getByRole('link', { name: title }).click();
  await expect(page).toHaveURL('/documentation-tunisienne');
});

test('a lesson switches to English and the choice is kept', async ({ page, student }) => {
  expect(student.email).toBeTruthy();
  await page.goto('/lecons/le-cycle-airac');
  await page.getByRole('button', { name: 'English' }).click();
  const heading = page.getByRole('heading', { level: 1, name: 'The AIRAC cycle' });
  await expect(heading).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 2, name: 'Worked example' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Exemple d’application' })).toHaveCount(
    0,
  );
  const arabic = page.locator('p[lang=ar]').first();
  await expect(arabic).toHaveCSS('direction', 'rtl');

  await page.goto('/lecons/lire-la-partie-gen');
  await expect(
    page.getByRole('heading', { level: 1, name: 'GEN: authorities and regulations' }),
  ).toBeVisible();
  // References show what was read, and what nobody has read.
  const references = page.locator('section', { hasText: 'Références' }).last();
  await expect(references.getByText('Texte consulté')).toHaveCount(4);
  await expect(references.getByText('Non vérifié')).toHaveCount(2);
  // A lesson without an English version stays in French, without a switch.
  await page.goto('/lecons/occupation-de-la-piste');
  await expect(page.getByRole('heading', { level: 1 })).toHaveAttribute('lang', 'fr');
  await expect(page.getByRole('button', { name: 'English' })).toHaveCount(0);
});

test('a quiz is answered in English', async ({ page, student }) => {
  expect(student.email).toBeTruthy();
  const quiz = quizzes.find((q) => q.subject === 'aip-airac')!;
  await page.goto('/matieres/0/aip-airac');
  await page.getByRole('button', { name: 'Commencer le quiz' }).click();
  await page.getByRole('button', { name: 'English' }).click();
  const legend = page.locator('legend');
  await expect(legend).toHaveAttribute('lang', 'en');
  const text = await legend.innerText();
  const source = quiz.questions.find((q) => q.en?.text === text)!;
  for (const answer of source.en!.correct) await page.getByLabel(answer, { exact: true }).check();
  await page.getByRole('button', { name: 'Valider ma réponse' }).click();
  await expect(page.getByRole('status')).toContainText(source.en!.explanation);
  await page.getByRole('button', { name: 'Français' }).click();
  await expect(legend).toHaveText(source.text);
  await expect(page.getByRole('status')).toContainText(source.explanation);
});

test('the NOTAM reader explains each item', async ({ page, student }) => {
  expect(student.email).toBeTruthy();
  const figure = await openTool(page, 'interpreter-des-notam');
  await figure.getByRole('button', { name: /^D\)/ }).click();
  await expect(figure.getByRole('status')).toContainText('chaque jour de 06:00 à 18:00 UTC');
  await figure.getByRole('radio', { name: 'A0150/27' }).check({ force: true });
  await expect(figure.getByRole('status')).toContainText('annule A0131/27');
  await expect(figure.getByRole('button', { name: /^C\)/ })).toHaveCount(0);
  await expect(figure.getByText('Ne jamais les utiliser pour préparer un vol')).toBeVisible();
});

test('the AIRAC calendar gives the dates around a change', async ({ page, student }) => {
  expect(student.email).toBeTruthy();
  await page.clock.setFixedTime('2026-12-24T12:00:00Z');
  const figure = await openTool(page, 'le-cycle-airac');
  await expect(figure.getByRole('status')).toHaveText('Changement prévu le 18 février 2027');
  await figure.getByRole('button', { name: 'Date précédente' }).click();
  // The worked example of the lesson.
  const rows = figure.getByRole('listitem');
  for (const [index, day] of [
    '26 novembre 2026',
    '10 décembre 2026',
    '24 décembre 2026',
    '21 janvier 2027',
    '4 février 2027',
    '18 février 2027',
  ].entries()) {
    await expect(rows.nth(index)).toContainText(day);
  }
  await expect(figure.getByText('(passé)')).toHaveCount(2);
});

for (const [slug, choice, meaning] of [
  ['zones-et-cartes-en-route', 'Zone dangereuse', 'ENR 5.1 donne la nature du danger'],
  ['cartes-d-aerodrome-et-de-procedure', 'Point chaud', 'incursion est connu'],
] as const) {
  test(`the fictional chart of ${slug} is explained and marked as such`, async ({
    page,
    student,
  }) => {
    expect(student.email).toBeTruthy();
    const figure = await openTool(page, slug);
    await expect(figure.getByText('CARTE FICTIVE — EXERCICE')).toBeVisible();
    await figure.getByRole('radio', { name: choice }).check({ force: true });
    await expect(figure.getByRole('status')).toContainText(meaning);
    // The highlighted item is inside the visible part of the chart, also on a phone.
    await expect(figure.locator('svg circle.stroke-sign')).toBeInViewport({ ratio: 0.99 });
    const { violations } = await new AxeBuilder({ page }).include('figure').analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
  });
}
