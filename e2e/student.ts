import { randomUUID } from 'node:crypto';
import { type APIRequestContext, expect, type Page, test as base } from '@playwright/test';
import { generate } from 'otplib';

const CONTROL = 'http://127.0.0.1:4011';
export const PASSWORD = 'Vecteur-Radar-7294';
export const newEmail = () => `etudiant-${randomUUID()}@example.org`;

async function control(path: string, email: string): Promise<string> {
  const response = await fetch(`${CONTROL}/${path}?email=${encodeURIComponent(email)}`);
  if (!response.ok) throw new Error(`${path}: ${await response.text()}`);
  return response.text();
}

/** The link in the last email sent to this address. */
export async function lastLink(email: string): Promise<string> {
  let link = '';
  await expect.poll(async () => (link = await control('last-link', email))).not.toBe('');
  return link;
}

/** A code from the "phone", accepted even if the previous one was used moments ago. */
export async function nextCode(email: string, secret: string): Promise<string> {
  await control('next-code', email);
  return generate({ secret });
}

export interface Student {
  email: string;
  secret: string;
  recoveryCodes: string[];
}

/** Creates a fully logged-in student through the API, in the browser's own cookie jar. */
export async function createStudent(request: APIRequestContext): Promise<Student> {
  const email = newEmail();
  await fetch(`${CONTROL}/next-code`);
  let csrf = '';
  const post = async <T>(path: string, data?: object): Promise<T> => {
    const response = await request.post(`/api/v1/auth/${path}`, {
      headers: { Origin: 'http://localhost:4173', 'X-CSRF-Token': csrf },
      ...(data && { data }),
    });
    if (!response.ok()) throw new Error(`${path}: ${response.status()} ${await response.text()}`);
    const text = await response.text();
    const body = (text ? JSON.parse(text) : {}) as T & { csrfToken?: string };
    csrf = body.csrfToken ?? csrf;
    return body;
  };
  await post('register', { email, password: PASSWORD });
  const token = (await lastLink(email)).split('#token=')[1];
  await post('verify-email', { token, password: PASSWORD });
  await post('login', { email, password: PASSWORD });
  const { manualKey } = await post<{ manualKey: string }>('2fa/setup');
  const secret = manualKey.replaceAll(' ', '');
  const { recoveryCodes } = await post<{ recoveryCodes: string[] }>('2fa/verify', {
    code: await generate({ secret }),
  });
  return { email, secret, recoveryCodes };
}

/** `student`: the page already belongs to a new, fully authenticated student. */
export const test = base.extend<{ student: Student; contentPolicy: void }>({
  // Every test also proves that the page works without breaking its own security policy.
  contentPolicy: [
    async ({ page }, use) => {
      const violations: string[] = [];
      page.on('console', (message) => {
        if (message.text().includes('Content Security Policy')) violations.push(message.text());
      });
      await use();
      expect(violations).toEqual([]);
    },
    { auto: true },
  ],
  student: async ({ page }, use) => use(await createStudent(page.request)),
});

/** Opens the menu first on small screens. */
export async function openMenuItem(page: Page, name: string): Promise<void> {
  const menu = page.getByRole('button', { name: 'Menu' });
  const nav = page.getByRole('navigation', { name: 'Navigation principale' });
  await expect(menu.or(nav)).toBeVisible();
  if (await menu.isVisible()) await menu.click();
  await nav.getByText(name, { exact: true }).click();
}

export { expect };
