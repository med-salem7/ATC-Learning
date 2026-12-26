import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, openMenuItem, test } from './student.js';

const MODULES = {
  airspace: 'classes-d-espace-aerien',
  aerodrome: 'occupation-de-la-piste',
  tower: 'travailler-avec-une-simulation-de-tour',
  forces: 'portance-trainee-et-decrochage',
  radar: 'separation-en-route',
  approach: 'guidage-radar-vers-la-finale',
  phases: 'structure-d-une-approche-aux-instruments',
};

async function openModule(page: Page, name: keyof typeof MODULES) {
  await page.goto(`/lecons/${MODULES[name]}`);
  const figure = page.locator('figure');
  await figure.scrollIntoViewIfNeeded();
  return figure;
}

/** Number of different colours: a scene that failed to draw is a single flat colour. */
async function coloursOf(page: Page): Promise<number> {
  const shot = await page.locator('canvas').screenshot();
  return page.evaluate(
    async (data) => {
      const image = new Image();
      image.src = data;
      await image.decode();
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
      context.drawImage(image, 0, 0);
      const { data: pixels } = context.getImageData(0, 0, image.width, image.height);
      const seen = new Set<number>();
      for (let i = 0; i < pixels.length; i += 4 * 7) {
        seen.add((pixels[i]! << 16) | (pixels[i + 1]! << 8) | pixels[i + 2]!);
      }
      return seen.size;
    },
    `data:image/png;base64,${shot.toString('base64')}`,
  );
}

for (const name of Object.keys(MODULES) as (keyof typeof MODULES)[]) {
  test(`the ${name} module draws, passes axe and has a 2D version`, async ({ page, student }) => {
    expect(student.email).toBeTruthy();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));

    const figure = await openModule(page, name);
    await expect(figure.locator('canvas')).toBeVisible();
    await expect.poll(() => coloursOf(page)).toBeGreaterThan(20);
    const { violations } = await new AxeBuilder({ page }).include('figure').analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);

    await figure.getByRole('button', { name: 'Voir en 2D' }).click();
    await expect(figure.locator('canvas')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('the home page shows the 3D aerodrome and the wheel still scrolls', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  // It is below the first screen, and drawn only when the visitor gets there.
  await page.locator('figure').scrollIntoViewIfNeeded();
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveCSS('touch-action', 'pan-y');
  if (isMobile) return;
  await canvas.hover();
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
});

test('without WebGL, the lesson keeps its drawing, text and controls', async ({
  page,
  student,
}) => {
  expect(student.email).toBeTruthy();
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  const downloads: string[] = [];
  page.on('request', (request) => downloads.push(request.url()));
  const figure = await openModule(page, 'radar');
  await expect(figure.getByText('La 3D n’est pas disponible')).toBeVisible();
  await expect(figure.locator('svg')).toBeVisible();
  await expect(figure.getByRole('button', { name: 'Voir en 3D' })).toHaveCount(0);
  // The large library is not even downloaded.
  expect(downloads.filter((url) => /Stage|Scene/.test(url))).toEqual([]);

  await expect(figure.getByText(/scénario : 5,7 NM/)).toBeVisible();
  await figure.getByLabel(/Distance de XYZ 456/).fill('42');
  await expect(figure.getByText(/scénario : 1,4 NM/)).toBeVisible();
  await figure.getByLabel('Moment du scénario').fill('5.12');
  await expect(figure.getByText('il fallait agir plus tôt')).toBeVisible();
  await figure.getByText('Face à face').click();
  await expect(figure.getByText('Écart vertical').locator('..')).toContainText(/1.000 ft/);
});

test('nothing moves by itself when the student prefers less motion', async ({ page, student }) => {
  expect(student.email).toBeTruthy();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const figure = await openModule(page, 'phases');
  await expect(figure.locator('canvas')).toBeVisible();
  const slider = figure.getByLabel('Moment du vol');
  await page.waitForTimeout(1_000);
  await expect(slider).toHaveValue('0');
  await figure.getByText('Croisière', { exact: true }).click();
  await expect(figure.getByText('L’avion garde son niveau.')).toBeVisible();
  await figure.getByRole('button', { name: 'Lecture' }).click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(18);
});

test('an airspace class is chosen with the keyboard', async ({ page, student }) => {
  expect(student.email).toBeTruthy();
  const figure = await openModule(page, 'airspace');
  await figure.getByRole('radio', { name: 'D' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(figure.getByText('Classe C : espace contrôlé.')).toBeVisible();
  await figure.getByRole('radio', { name: 'A', exact: true }).check({ force: true });
  await expect(figure.getByText('Les vols VFR ne sont pas admis.')).toHaveCount(2);
});

test('the tower exercise refuses early clearances and ends with a result', async ({
  page,
  student,
}) => {
  test.setTimeout(75_000);
  expect(student.email).toBeTruthy();
  const figure = await openModule(page, 'tower');
  const takeOff = figure.getByRole('button', { name: /autorisé à décoller/ });
  await expect(takeOff).toBeDisabled();
  await figure.getByRole('button', { name: 'Commencer l’exercice' }).click();
  await takeOff.click();
  await expect(figure.getByText('Trop tôt : ABC 123 n’a pas encore dégagé')).toBeVisible();
  // The student watches: keep trying until the runway is clear.
  const lineUp = figure.getByRole('button', { name: /alignez-vous/ });
  await expect(async () => {
    await lineUp.click({ timeout: 500 });
    await expect(figure.getByText('s’aligne derrière lui')).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 25_000, intervals: [2_000] });
  await page.waitForTimeout(10_000);
  await takeOff.click();
  await expect(figure.getByText('XYZ 456 décolle.')).toBeVisible();
  await expect(figure.getByText(/Exercice terminé/)).toBeVisible({ timeout: 25_000 });
});

test('losing the graphics card brings the drawing back', async ({ page, student }) => {
  expect(student.email).toBeTruthy();
  const figure = await openModule(page, 'forces');
  await expect(figure.locator('canvas')).toBeVisible();
  await expect.poll(() => coloursOf(page)).toBeGreaterThan(20);
  await figure.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  });
  await expect(figure.locator('svg')).toBeVisible();
  await figure.getByRole('button', { name: 'Voir en 3D' }).click();
  await expect(figure.locator('canvas')).toBeVisible();
});

test('every graphics context is released, on closing and on leaving', async ({ page, student }) => {
  expect(student.email).toBeTruthy();
  await page.addInitScript(() => {
    const counts = { opened: 0, lost: 0 };
    Object.assign(window, { counts });
    const seen = new WeakSet<HTMLCanvasElement>();
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with apply below
    const original = HTMLCanvasElement.prototype.getContext as (...args: unknown[]) => unknown;
    Object.assign(HTMLCanvasElement.prototype, {
      getContext(this: HTMLCanvasElement, ...args: unknown[]) {
        const context = original.apply(this, args);
        if (args[0] === 'webgl2' && context && !seen.has(this)) {
          seen.add(this);
          counts.opened += 1;
          this.addEventListener('webglcontextlost', () => (counts.lost += 1));
        }
        return context;
      },
    });
  });
  const stillOpen = () =>
    page.evaluate(() => {
      const { counts } = window as unknown as { counts: { opened: number; lost: number } };
      return counts.opened > 0 ? counts.opened - counts.lost : NaN;
    });
  const figure = await openModule(page, 'forces');
  for (let round = 0; round < 3; round += 1) {
    await expect(figure.locator('canvas')).toBeVisible();
    await expect.poll(stillOpen).toBe(1);
    await figure.getByRole('button', { name: 'Voir en 2D' }).click();
    await expect.poll(stillOpen).toBe(0);
    await figure.getByRole('button', { name: 'Voir en 3D' }).click();
  }
  await expect.poll(stillOpen).toBe(1);
  await openMenuItem(page, 'Signets');
  await expect.poll(stillOpen).toBe(0);
});
