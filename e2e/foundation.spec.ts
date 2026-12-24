import { expect, test } from '@playwright/test';

test('the browser reaches the database through the API', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  page.on('pageerror', (error) => problems.push(error.message));

  const response = page.waitForResponse('**/api/v1/health/ready');
  await page.goto('/');
  expect((await response).status()).toBe(200);
  await expect(page.getByRole('status')).toHaveText('Service opérationnel');
  await expect(page.getByText(/ni affiliée officiellement à l’OACA/)).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  expect(problems).toEqual([]);
});

test('an outage is reported and can be retried', async ({ page }) => {
  await page.route('**/api/v1/health/ready', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText(/Impossible de joindre le service/, {
    timeout: 15_000,
  });
  await page.unroute('**/api/v1/health/ready');
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await expect(page.getByRole('status')).toHaveText('Service opérationnel');
});

test('unknown pages lead back home', async ({ page }) => {
  await page.goto('/inconnue');
  await expect(page.getByRole('heading', { name: 'Page introuvable' })).toBeVisible();
  await page.getByRole('link', { name: 'Retour à l’accueil' }).click();
  await expect(page).toHaveURL('/');
});
