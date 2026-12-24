import { expect, lastLink, newEmail, nextCode, openMenuItem, PASSWORD, test } from './student.js';

test('a student registers, activates 2FA, logs out and returns with a recovery code', async ({
  page,
}) => {
  const email = newEmail();
  // The page asked for first is where the student ends up.
  await page.goto('/lecons?recherche=piste');
  await expect(page).toHaveURL('/connexion');
  await page.getByRole('link', { name: 'Créer un compte' }).click();

  await page.getByLabel('Adresse e-mail').fill('pas-une-adresse');
  await page.getByLabel('Mot de passe').fill('court');
  await page.getByRole('button', { name: 'Créer mon compte' }).click();
  await expect(page.getByLabel('Adresse e-mail')).toBeFocused();
  await expect(page.getByLabel('Mot de passe')).toHaveAttribute('aria-invalid', 'true');

  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe').fill(PASSWORD);
  await page.getByRole('button', { name: 'Créer mon compte' }).click();
  await expect(page.getByRole('heading', { name: 'Consultez votre messagerie' })).toBeFocused();

  // Before confirming the address, the right password is not enough.
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe').fill(PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('link', { name: 'Recevoir un nouveau lien' })).toBeVisible();

  await page.goto(await lastLink(email));
  await expect(page).toHaveURL('/verification-email');
  await page.getByLabel('Mot de passe').fill(PASSWORD);
  await page.getByRole('button', { name: 'Confirmer mon adresse' }).click();
  await page.getByRole('link', { name: 'Se connecter' }).click();

  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe').fill(PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL('/configuration-2fa');
  await expect(page.getByAltText(/Code QR/)).toBeVisible();

  // The password alone opens nothing.
  await page.goto('/tableau-de-bord');
  await expect(page).toHaveURL('/configuration-2fa');

  await page.getByText('Impossible de scanner ?').click();
  const secret = (await page.locator('details code').innerText()).replaceAll(' ', '');
  await page.getByLabel('Code à six chiffres').fill(await nextCode(email, secret));
  await page.getByRole('button', { name: 'Activer' }).click();

  const list = page.getByRole('list', { name: 'Vos codes de secours' }).getByRole('listitem');
  await expect(list).toHaveCount(10);
  const codes = await list.allInnerTexts();
  await expect(page.getByRole('button', { name: 'Continuer' })).toBeDisabled();
  await page.getByLabel(/J’ai conservé mes codes/).check();
  await page.getByRole('button', { name: 'Continuer' }).click();
  await expect(page).toHaveURL('/tableau-de-bord');

  await openMenuItem(page, 'Se déconnecter');
  await expect(page).toHaveURL('/');
  await page.goto('/lecons?recherche=piste');
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe').fill(PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL('/verification');
  await page.getByRole('button', { name: 'Utiliser un code de secours' }).click();
  await page.getByLabel('Code de secours', { exact: true }).fill(codes[0] ?? '');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByText('Il vous reste 9 codes de secours.')).toBeVisible();
  await page.getByRole('button', { name: 'Continuer' }).click();
  await expect(page).toHaveURL('/lecons?recherche=piste');
});

test('wrong credentials and wrong codes are refused', async ({ page, student }) => {
  await page.goto('/tableau-de-bord');
  await openMenuItem(page, 'Se déconnecter');
  await expect(page).toHaveURL('/');
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(student.email);
  await page.getByLabel('Mot de passe').fill('Mauvais-Mot-De-Passe-1');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Mot de passe').fill(PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();

  const code = await nextCode(student.email, student.secret);
  await page.getByLabel('Code à six chiffres').fill(code === '000000' ? '111111' : '000000');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Code à six chiffres').fill(code);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL('/tableau-de-bord');
});

test('a forgotten password is replaced, and 2FA is still asked', async ({ page, student }) => {
  await page.goto('/mot-de-passe-oublie');
  await page.getByLabel('Adresse e-mail').fill(student.email);
  await page.getByRole('button', { name: 'Recevoir un lien' }).click();
  await expect(page.getByRole('status')).toContainText('Si un compte existe');

  await expect.poll(() => lastLink(student.email)).toContain('/reinitialisation#');
  await page.goto(await lastLink(student.email));
  const password = 'Balise-Vecteur-8513';
  await page.getByLabel('Nouveau mot de passe').fill(password);
  await page.getByRole('button', { name: 'Enregistrer le mot de passe' }).click();
  await expect(page.getByRole('heading', { name: 'Mot de passe enregistré' })).toBeVisible();
  await page.getByRole('link', { name: 'Se connecter' }).click();

  await page.getByLabel('Adresse e-mail').fill(student.email);
  await page.getByLabel('Mot de passe').fill(password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL('/verification');
});

test('a used or damaged link offers a new one', async ({ page }) => {
  await page.goto(`/verification-email#token=${'a'.repeat(43)}`);
  await page.getByLabel('Mot de passe').fill(PASSWORD);
  await page.getByRole('button', { name: 'Confirmer mon adresse' }).click();
  await expect(page.getByRole('button', { name: 'Recevoir un nouveau lien' })).toBeVisible();
});
