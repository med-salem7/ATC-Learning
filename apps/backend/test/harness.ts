import { randomBytes } from 'node:crypto';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { SessionResponse, TotpSetupResponse, TotpVerifyResponse } from '@atc/shared';
import { generate } from 'otplib';
import request, { type Response } from 'supertest';
import { createApp } from '../src/app.js';
import { createDatabase } from '../src/database/client.js';
import { createAvatarStorage } from '../src/services/avatar-storage.js';
import { createBackgroundTasks } from '../src/services/background.js';
import type { Mail } from '../src/services/mailer.js';
import { createPasswordHasher } from '../src/services/password-hasher.js';
import { createLogger } from '../src/utils/logger.js';
import { testDatabaseUrl } from './test-env.js';

/** https, so that production cookie rules are the ones under test. */
export const ORIGIN = 'https://atc.example';
export const PASSWORD = 'Vecteur-Radar-7294';
export const COOKIE = '__Host-atc_session';

/** Cheap on purpose; unit tests cover the production cost. */
export const createTestHasher = () => createPasswordHasher({ memoryCost: 1_024, timeCost: 2 });

export const testEnv = {
  APP_ORIGIN: ORIGIN,
  TRUST_PROXY_HOPS: 0,
  TOTP_ENCRYPTION_KEYS: [{ id: 't1', key: randomBytes(32) }],
  HMAC_KEY: randomBytes(32),
};

type Method = 'get' | 'post' | 'patch' | 'delete' | 'put';

/** A browser-like client: keeps the cookie and CSRF token the server gives it. */
export class Client {
  cookie: string | undefined;
  csrf: string | undefined;

  constructor(private readonly app: ReturnType<typeof createApp>) {}

  async send(
    method: Method,
    path: string,
    body?: object,
    headers: Record<string, string> = {},
  ): Promise<Response> {
    const defaults: Record<string, string> = { Origin: ORIGIN };
    if (this.cookie) defaults.Cookie = `${COOKIE}=${this.cookie}`;
    if (this.csrf) defaults['X-CSRF-Token'] = this.csrf;
    const agent = request(this.app);
    const response = await agent[method](`/api/v1${path}`)
      .set({ ...defaults, ...headers })
      .send(body);
    const set = response.get('Set-Cookie')?.find((value) => value.startsWith(`${COOKIE}=`));
    if (set) this.cookie = /=([^;]*)/.exec(set)?.[1] || undefined;
    const { csrfToken } = (response.body ?? {}) as Partial<SessionResponse>;
    if (csrfToken) this.csrf = csrfToken;
    return response;
  }

  get = (path: string, headers?: Record<string, string>) =>
    this.send('get', path, undefined, headers);
  post = (path: string, body?: object, headers?: Record<string, string>) =>
    this.send('post', path, body, headers);

  fork(): Client {
    const copy = new Client(this.app);
    copy.cookie = this.cookie;
    copy.csrf = this.csrf;
    return copy;
  }
}

export function createHarness() {
  const db = createDatabase(testDatabaseUrl('TEST_DATABASE_URL'));
  const mails: Mail[] = [];
  const logs: string[] = [];
  const logger = createLogger('trace', { write: (line: string) => void logs.push(line) });
  const background = createBackgroundTasks(logger);
  const control = {
    deliverable: true,
    /** Body of the breach service, or an error to simulate an outage. */
    breach: (() => '') as (url: string) => string,
  };
  const uploadDir = mkdtempSync(join(tmpdir(), 'atc-avatars-'));
  const app = createApp({
    env: testEnv,
    logger,
    db,
    background,
    sendMail: (mail) => Promise.resolve(void mails.push(mail)),
    hasher: createTestHasher(),
    avatars: createAvatarStorage(uploadDir),
    emailDomainAcceptsMail: () => Promise.resolve(control.deliverable),
    fetch: (url) => new Promise((resolve) => resolve(new Response(control.breach(url as string)))),
  });

  const client = () => new Client(app);

  async function lastToken(to: string): Promise<string> {
    await background.idle();
    const mail = mails.findLast((m) => m.to === to && m.text.includes('#token='));
    const token = /#token=([\w-]+)/.exec(mail?.text ?? '')?.[1];
    if (!token) throw new Error(`No link was sent to ${to}`);
    return token;
  }

  /** Lets a test use the current code again without waiting 30 seconds. */
  const forgetTotpStep = (email: string) =>
    db.user.update({ where: { email }, data: { totpLastUsedStep: null } });

  async function register(email: string, password = PASSWORD) {
    const c = client();
    const response = await c.post('/auth/register', { email, password });
    if (response.status !== 202) throw new Error(`register: ${response.text}`);
    return c;
  }

  async function registerVerified(email: string) {
    const c = await register(email);
    const token = await lastToken(email);
    const response = await c.post('/auth/verify-email', { token, password: PASSWORD });
    if (response.status !== 204) throw new Error(`verify: ${response.text}`);
    return c;
  }

  const login = (c: Client, email: string, password = PASSWORD) =>
    c.post('/auth/login', { email, password });

  /** Creates an account and takes it to the fully authenticated state. */
  async function enrol(email: string) {
    const c = await registerVerified(email);
    await login(c, email);
    const { manualKey: secret } = (await c.post('/auth/2fa/setup')).body as TotpSetupResponse;
    const activation = await c.post('/auth/2fa/verify', { code: await generate({ secret }) });
    const { recoveryCodes } = activation.body as TotpVerifyResponse;
    if (activation.status !== 200 || !recoveryCodes) throw new Error(activation.text);
    await forgetTotpStep(email);
    return { client: c, secret, recoveryCodes, email, code: () => generate({ secret }) };
  }

  return {
    app,
    uploadDir,
    db,
    mails,
    logs,
    control,
    background,
    client,
    lastToken,
    forgetTotpStep,
    register,
    registerVerified,
    login,
    enrol,
    async reset() {
      await background.idle();
      await db.user.deleteMany();
      await db.rateLimit.deleteMany();
      for (const name of readdirSync(uploadDir)) rmSync(join(uploadDir, name));
      mails.length = 0;
      logs.length = 0;
      control.deliverable = true;
      control.breach = () => '';
    },
    async close() {
      await background.idle();
      await db.$disconnect();
      rmSync(uploadDir, { recursive: true });
    },
  };
}
