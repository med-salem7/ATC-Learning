import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './student.js';

const LESSONS = {
  circuit: 'circuit-d-aerodrome-et-sequence',
  holding: 'roulage-et-points-d-attente',
  vertical: 'quand-et-comment-separer',
  wake: 'turbulence-de-sillage-et-espacements',
  approach: 'feux-d-approche-papi-et-panneaux',
};

/** Clips still being rendered: no lesson shows them yet. */
const PENDING = ['circuit', 'vertical', 'wake', 'approach'];

for (const [name, slug] of Object.entries(LESSONS)) {
  test(`the ${name} video waits for the student, plays and follows its steps`, async ({
    page,
    student,
  }) => {
    test.fixme(PENDING.includes(name), 'clip not rendered yet');
    expect(student.email).toBeTruthy();
    const requested: string[] = [];
    page.on('request', (request) => requested.push(request.url()));
    await page.goto(`/lecons/${slug}`);
    const figure = page.locator('figure');
    const video = figure.locator('video');
    await video.scrollIntoViewIfNeeded();
    await expect(video).toHaveAccessibleName(/^Vidéo :/);

    // The poster only: no film is downloaded, and nothing moves, before the student asks.
    await page.waitForTimeout(500);
    expect(requested.filter((url) => /\.(webm|mp4)/.test(url))).toEqual([]);
    expect(requested.some((url) => /\.jpg/.test(url))).toBe(true);

    const last = figure.getByRole('button').last();
    await last.click();
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => [v.videoWidth, v.error?.code ?? 0]))
      .toEqual([1024, 0]);
    await expect(last).toHaveAttribute('aria-current', 'step');
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 15_000 })
      .toBeGreaterThan(5);

    await video.evaluate((v: HTMLVideoElement) => v.pause());
    await figure.getByRole('button').first().click();
    await expect(figure.getByRole('button').first()).toHaveAttribute('aria-current', 'step');

    const { violations } = await new AxeBuilder({ page }).include('figure').analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
  });
}
