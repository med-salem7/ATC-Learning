import { loadContent } from '../apps/backend/src/content/load.js';
import { createStudent, expect, nextCode, openMenuItem, PASSWORD, test } from './student.js';

const LESSON = 'lecons';

/** Year, subject and lesson of the real content that have both a lesson and a quiz. */
const content = loadContent('content');
/** The totals of the dashboard leave out the documentation module (year 0). */
const moduleTopics = content.structure.years
  .filter((year) => year.number === 0)
  .flatMap((year) => year.subjects.flatMap((s) => s.topics.map((topic) => topic.slug)));
const yearLessons = content.lessons.filter((l) => !moduleTopics.includes(l.topic));

test('a lesson is found, read, bookmarked and completed', async ({ page, student }) => {
  expect(student.email).toBeTruthy();
  await page.goto('/tableau-de-bord');
  await expect(page.getByText('0 leçon terminée', { exact: true })).toBeVisible();
  await expect(page.getByText(`${yearLessons.length} leçons restantes`)).toBeVisible();

  await openMenuItem(page, 'Leçons');
  await page.getByLabel('Chercher dans les titres').fill('zzzz');
  await expect(page.getByText('Aucune leçon ne correspond')).toBeVisible();
  const title = yearLessons[0]?.title ?? '';
  await page.getByLabel('Chercher dans les titres').fill(title);
  await expect(page).toHaveURL(new RegExp(`/${LESSON}\\?recherche=`));
  await page.getByRole('link', { name: title }).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeFocused();
  await expect(page.getByText('Brouillon non relu.')).toBeVisible();

  // Reading to the end is recorded, and offered again on the next visit.
  const saved = page.waitForRequest(
    (request) =>
      request.url().endsWith('/progress') &&
      request.method() === 'PUT' &&
      (request.postDataJSON() as { sectionPosition: number }).sectionPosition > 1,
  );
  await page.locator('#section-2').scrollIntoViewIfNeeded();
  await page.locator('#section-2').evaluate((element) => element.scrollIntoView());
  await saved;
  await page.reload();
  await expect(page.getByRole('link', { name: /Reprendre à/ })).toBeVisible();

  await page.getByRole('button', { name: 'Ajouter un signet' }).click();
  await expect(page.getByRole('button', { name: 'Retirer le signet' })).toBeVisible();
  await page.getByRole('button', { name: 'Marquer comme terminée' }).click();
  await expect(page.getByRole('button', { name: 'Marquer comme non terminée' })).toBeVisible();

  await openMenuItem(page, 'Signets');
  await expect(page.getByRole('link', { name: title })).toBeVisible();
  await openMenuItem(page, 'Tableau de bord');
  await expect(page.getByText('1 leçon terminée', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Leçons consultées récemment' })).toBeVisible();
  await page.getByText('Voir les chiffres').click();
  await expect(page.getByText(/ : 1 leçon, 0 quiz/)).toBeVisible();
});

test('years and subjects lead to lessons, and the address keeps the year', async ({
  page,
  student,
}) => {
  expect(student.email).toBeTruthy();
  await page.goto('/tableau-de-bord');
  await page.getByRole('link', { name: /Deuxième année/ }).click();
  await expect(page).toHaveURL('/tableau-de-bord?annee=2');
  await page.reload();
  await expect(page.getByRole('link', { name: /Deuxième année/ })).toHaveAttribute(
    'aria-current',
    'true',
  );
  const subject = content.structure.years[1]?.subjects[0];
  await page.getByRole('link', { name: subject?.title ?? '' }).click();
  await expect(page.getByRole('heading', { level: 1, name: subject?.title ?? '' })).toBeVisible();
  for (const topic of subject?.topics ?? []) {
    await expect(page.getByRole('heading', { level: 2, name: topic.title })).toBeVisible();
  }
  await page.locator('.strip a').first().click();
  await page.getByRole('link', { name: subject?.title ?? '', exact: true }).click();
  await expect(page).toHaveURL(`/matieres/2/${subject?.slug}`);
  await page.getByRole('link', { name: 'Deuxième année' }).click();
  await expect(page).toHaveURL('/tableau-de-bord?annee=2');
});

for (const mode of ['IMMEDIATE', 'AFTER_SUBMIT'] as const) {
  test(`a quiz is answered, submitted and explained (${mode})`, async ({ page, student }) => {
    expect(student.email).toBeTruthy();
    const quiz = content.quizzes.find((candidate) => candidate.feedback === mode);
    if (!quiz) throw new Error(`No quiz with mode ${mode}`);
    const year = content.structure.years.find(({ subjects }) =>
      subjects.some(({ slug }) => slug === quiz.subject),
    );
    await page.goto(`/matieres/${year?.number}/${quiz.subject}`);
    const card = page.locator('aside div', {
      has: page.getByRole('heading', { name: quiz.title }),
    });
    await card.getByRole('button', { name: 'Commencer le quiz' }).click();
    await expect(page).toHaveURL(/\/quiz\/[\w-]+$/);

    const total = Number(
      /sur (\d+)/.exec(await page.getByText(/^Question \d+ sur \d+$/).innerText())?.[1],
    );
    // Every answer right except the first, which stays empty.
    const second = page.getByRole('button', { name: 'Question 2, sans réponse' });
    await second.click();
    await expect(second).toHaveCSS('background-color', 'rgb(245, 196, 0)');
    for (let position = 2; position <= total; position += 1) {
      await expect(page.getByText(`Question ${position} sur ${total}`)).toBeVisible();
      const text = await page.locator('legend').innerText();
      const source = quiz.questions.find((question) => question.text.trim() === text.trim());
      if (!source) throw new Error(`Unknown question: ${text}`);
      for (const option of source.correct) {
        await page.getByLabel(option, { exact: true }).check();
      }
      if (mode === 'IMMEDIATE') {
        await page.getByRole('button', { name: 'Valider ma réponse' }).click();
        await expect(page.getByRole('status')).toContainText('Correct');
        await page.getByRole('button', { name: 'Continuer' }).click();
      } else {
        await page.getByRole('button', { name: 'Enregistrer et continuer' }).click();
        await expect(page.getByText('Bonne réponse')).toHaveCount(0);
      }
    }
    await expect(page.getByText('Une question est sans réponse.')).toBeVisible();
    // Leaving and coming back loses nothing.
    await page.reload();
    await expect(page.getByText(`Question 1 sur ${total}`)).toBeVisible();
    await page.getByRole('button', { name: 'Terminer', exact: true }).click();
    await page.getByRole('button', { name: 'Terminer et voir mon résultat' }).click();

    await expect(page.getByText(new RegExp(`^${total - 1} sur ${total}, soit`))).toBeVisible();
    await expect(page.getByText('Sans réponse')).toHaveCount(1);
    await page.getByRole('link', { name: 'Retour à la matière' }).click();
    await expect(page).toHaveURL(`/matieres/${year?.number}/${quiz.subject}`);
    await openMenuItem(page, 'Mes quiz');
    await expect(page.getByRole('link', { name: quiz.title })).toBeVisible();
    await openMenuItem(page, 'Tableau de bord');
    await expect(page.getByText(/% de réussite sur un quiz terminé/)).toBeVisible();
  });
}

test('the account page changes the name and the picture', async ({ page, student }) => {
  await page.goto('/compte');
  await expect(page.getByText(student.email)).toBeVisible();
  await page.getByLabel('Nom affiché').fill('Étudiant Test');
  await page.getByRole('button', { name: 'Enregistrer le nom' }).click();
  await expect(page.getByText('Nom enregistré')).toBeVisible();

  const picture = page.getByLabel('Choisir une photo');
  await picture.setInputFiles({
    name: 'faux.png',
    mimeType: 'image/png',
    buffer: Buffer.from('pas une image'),
  });
  await expect(page.getByRole('alert')).toContainText('n’est pas une image');
  await picture.setInputFiles({
    name: 'photo.png',
    mimeType: 'image/png',
    buffer: await page.screenshot(),
  });
  const shown = page.getByAltText('Votre photo de profil');
  await expect(shown).toBeVisible();
  await expect
    .poll(() => shown.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);

  await page.reload();
  await expect(page.getByLabel('Nom affiché')).toHaveValue('Étudiant Test');
  await page.getByRole('button', { name: 'Supprimer la photo' }).click();
  await expect(page.getByText('Aucune photo.')).toBeVisible();
});

test('another student in a second tab never sees the first one’s data', async ({
  page,
  student,
}) => {
  await page.goto('/compte');
  await expect(page.getByText(student.email)).toBeVisible();
  // Same browser, new login elsewhere: the first tab still holds the old session's token.
  await page.context().clearCookies();
  const other = await createStudent(page.request);
  await page.getByLabel('Nom affiché').fill('Trop tard');
  await page.getByRole('button', { name: 'Enregistrer le nom' }).click();
  await expect(page.getByText(other.email)).toBeVisible();
  await expect(page.getByText(student.email)).toHaveCount(0);
  await expect(page.getByLabel('Nom affiché')).toHaveValue('');
});

test('an expired session asks for a login, then returns to the same page', async ({
  page,
  student,
}) => {
  await page.goto('/signets');
  await expect(page.getByText('Aucun signet.')).toBeVisible();
  await page.context().clearCookies();
  await openMenuItem(page, 'Mes quiz');
  await expect(page).toHaveURL('/connexion');
  await page.getByLabel('Adresse e-mail').fill(student.email);
  await page.getByLabel('Mot de passe').fill(PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.getByLabel('Code à six chiffres').fill(await nextCode(student.email, student.secret));
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL('/quiz');
});
