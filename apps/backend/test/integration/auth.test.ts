import { createHash } from 'node:crypto';
import type {
  RecoveryResponse,
  SessionResponse,
  TotpSetupResponse,
  TotpVerifyResponse,
} from '@atc/shared';
import { generate } from 'otplib';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { purgeExpired } from '../../src/services/maintenance.js';
import { type Client, COOKIE, createHarness, PASSWORD } from '../harness.js';

const h = createHarness();
beforeEach(() => h.reset());
afterAll(() => h.close());

const A = 'amira@example.tn';
const codeOf = (response: { body: unknown }) =>
  (response.body as { error?: { code: string } }).error?.code;
const stageOf = async (c: Client) => ((await c.get('/auth/session')).body as SessionResponse).stage;
/** The one educational/private endpoint of this phase stands for all of them. */
const privateAccess = async (c: Client) => {
  const response = await c.get('/users/me');
  return [response.status, codeOf(response)];
};
const past = () => new Date(Date.now() - 1_000);

describe('authentication state machine', () => {
  it('grants access only in state 5', async () => {
    const c = h.client();
    // 1. Unregistered
    expect(await privateAccess(c)).toEqual([401, 'UNAUTHENTICATED']);
    expect((await h.login(c, A)).status).toBe(401);

    // 2. Registered, email not verified
    await h.register(A);
    const refused = await h.login(c, A);
    expect([refused.status, codeOf(refused)]).toEqual([403, 'EMAIL_NOT_VERIFIED']);
    expect(c.cookie).toBeUndefined();
    expect(await privateAccess(c)).toEqual([401, 'UNAUTHENTICATED']);

    // 3. Verified, 2FA not configured
    await c.post('/auth/verify-email', { token: await h.lastToken(A), password: PASSWORD });
    expect((await h.login(c, A)).body).toMatchObject({ stage: 'PENDING_2FA_SETUP' });
    expect(await privateAccess(c)).toEqual([403, 'TWO_FACTOR_REQUIRED']);
    expect(codeOf(await c.post('/auth/recovery', { recoveryCode: 'A'.repeat(16) }))).toBe(
      'FORBIDDEN',
    );
    const setup = (await c.post('/auth/2fa/setup')).body as TotpSetupResponse;
    expect(setup.qrCodeDataUrl).toMatch(/^data:image\/png;base64,/);
    expect(await privateAccess(c)).toEqual([403, 'TWO_FACTOR_REQUIRED']);

    // 5. Fully authenticated
    const code = () => generate({ secret: setup.manualKey });
    const activation = (await c.post('/auth/2fa/verify', { code: await code() }))
      .body as TotpVerifyResponse;
    expect(activation.stage).toBe('FULL');
    expect(activation.recoveryCodes).toHaveLength(10);
    expect(await privateAccess(c)).toEqual([200, undefined]);

    // 4. 2FA configured, awaiting authentication, on another device
    await h.forgetTotpStep(A);
    const other = h.client();
    expect((await h.login(other, A)).body).toMatchObject({ stage: 'PENDING_2FA' });
    expect(await privateAccess(other)).toEqual([403, 'TWO_FACTOR_REQUIRED']);
    expect(codeOf(await other.post('/auth/2fa/setup'))).toBe('FORBIDDEN');
    const done = await other.post('/auth/2fa/verify', { code: await code() });
    expect(done.body).toEqual({ stage: 'FULL', csrfToken: other.csrf });
    expect(await privateAccess(other)).toEqual([200, undefined]);
  });

  it('denies unknown API routes by default', async () => {
    expect((await h.client().get('/anything')).status).toBe(401);
    const { client } = await h.enrol(A);
    expect((await client.get('/anything')).status).toBe(404);
  });
});

describe('registration', () => {
  const attempt = (password: string, email = A) =>
    h.client().post('/auth/register', { email, password });

  it.each([
    ['short', 'Abc1!'],
    ['without uppercase', 'vecteur-radar-7294'],
    ['without lowercase', 'VECTEUR-RADAR-7294'],
    ['without number', 'Vecteur-Radar-Tour'],
    ['without special character', 'VecteurRadar7294'],
    ['a decorated common password', 'Password2024!'],
    ['a common password with substitutions', 'P@ssw0rd!!!!!'],
    ['containing the email name', 'Amira-Radar-7294'],
  ])('rejects a password %s', async (_name, password) => {
    const response = await attempt(password);
    expect([response.status, codeOf(response)]).toEqual([400, 'VALIDATION_FAILED']);
    expect(await h.db.user.count()).toBe(0);
  });

  it('rejects breached passwords, sending only a hash prefix', async () => {
    const digest = createHash('sha1').update(PASSWORD).digest('hex').toUpperCase();
    let requested = '';
    h.control.breach = (url) => {
      requested = url;
      return `${'0'.repeat(35)}:3\r\n${digest.slice(5)}:12\r\n`;
    };
    expect((await attempt(PASSWORD)).status).toBe(400);
    expect(requested).toBe(`https://api.pwnedpasswords.com/range/${digest.slice(0, 5)}`);
    h.control.breach = () => `${digest.slice(5)}:0`; // padding entry
    expect((await attempt(PASSWORD)).status).toBe(202);
  });

  it('stays available when the breach service is down', async () => {
    h.control.breach = () => {
      throw new Error('offline');
    };
    expect((await attempt(PASSWORD)).status).toBe(202);
  });

  it('rejects bad emails, undeliverable domains and unknown fields', async () => {
    expect((await attempt(PASSWORD, 'not-an-email')).status).toBe(400);
    h.control.deliverable = false;
    expect((await attempt(PASSWORD)).body).toMatchObject({
      error: { fields: { email: ['domain cannot receive email'] } },
    });
    h.control.deliverable = true;
    const extra = await h
      .client()
      .post('/auth/register', { email: A, password: PASSWORD, emailVerified: true });
    expect(extra.status).toBe(400);
  });

  it('answers identically for new and existing accounts', async () => {
    await h.registerVerified(A);
    const [known, fresh] = [
      await attempt(PASSWORD, A.toUpperCase()),
      await attempt(PASSWORD, 'new@example.tn'),
    ];
    expect([known.status, known.text]).toEqual([fresh.status, fresh.text]);
    await h.background.idle();
    expect(h.mails.findLast((m) => m.to === A)?.subject).toBe('Vous avez déjà un compte');
    expect(await h.db.user.count()).toBe(2);
  });

  it('creates one account from simultaneous requests', async () => {
    const statuses = (await Promise.all([1, 2, 3].map(() => attempt(PASSWORD)))).map(
      (r) => r.status,
    );
    expect(statuses).toEqual([202, 202, 202]);
    expect(await h.db.user.count()).toBe(1);
  });

  it('does not let a stranger pre-register someone else’s address', async () => {
    await h.register(A, 'Pirate-Controle-5518');
    // The owner clicks the link of the stranger's registration with their own password.
    const token = await h.lastToken(A);
    const c = h.client();
    expect(codeOf(await c.post('/auth/verify-email', { token, password: PASSWORD }))).toBe(
      'INVALID_CREDENTIALS',
    );
    // Then registers normally: the stranger's password and link stop working.
    await h.register(A);
    expect(
      codeOf(await c.post('/auth/verify-email', { token, password: 'Pirate-Controle-5518' })),
    ).toBe('TOKEN_INVALID');
    await c.post('/auth/verify-email', { token: await h.lastToken(A), password: PASSWORD });
    expect((await h.login(c, A, 'Pirate-Controle-5518')).status).toBe(401);
    expect((await h.login(c, A)).status).toBe(200);
  });

  it('is rate-limited per address', async () => {
    const statuses = [];
    for (let i = 0; i < 5; i += 1) statuses.push((await attempt(PASSWORD)).status);
    expect(statuses).toEqual([202, 202, 202, 202, 429]);
  });
});

describe('email verification', () => {
  it('stores only a hash, works once and expires', async () => {
    const c = await h.register(A);
    const token = await h.lastToken(A);
    const row = await h.db.verificationToken.findFirstOrThrow();
    expect(JSON.stringify(row)).not.toContain(token);
    const hours = (row.expiresAt.getTime() - Date.now()) / 3_600_000;
    expect(hours).toBeGreaterThan(23.9);
    expect(hours).toBeLessThanOrEqual(24);

    await h.db.verificationToken.updateMany({ data: { expiresAt: past() } });
    const verify = () => c.post('/auth/verify-email', { token, password: PASSWORD });
    expect(codeOf(await verify())).toBe('TOKEN_INVALID');
    await h.db.verificationToken.updateMany({ data: { expiresAt: new Date(Date.now() + 60_000) } });
    expect((await verify()).status).toBe(204);
    expect(codeOf(await verify())).toBe('TOKEN_INVALID');
  });

  it('resends a new link, reveals nothing and is rate-limited', async () => {
    const c = await h.register(A);
    const first = await h.lastToken(A);
    const resend = (email: string) => c.post('/auth/resend-verification', { email });
    const [known, unknown] = [await resend(A), await resend('nobody@example.tn')];
    expect([known.status, known.text]).toEqual([unknown.status, unknown.text]);
    const second = await h.lastToken(A);
    expect(second).not.toBe(first);
    expect(h.mails.some((m) => m.to === 'nobody@example.tn')).toBe(false);
    const old = await c.post('/auth/verify-email', { token: first, password: PASSWORD });
    expect(codeOf(old)).toBe('TOKEN_INVALID');
    for (let i = 0; i < 3; i += 1) await resend(A);
    expect((await resend(A)).status).toBe(429);
  });

  it('does not accept a password-reset link', async () => {
    const c = await h.registerVerified(A);
    await c.post('/auth/password/forgot', { email: A });
    const token = await h.lastToken(A);
    const response = await c.post('/auth/verify-email', { token, password: PASSWORD });
    expect(codeOf(response)).toBe('TOKEN_INVALID');
  });
});

describe('login', () => {
  it('answers identically for a wrong password and an unknown account', async () => {
    await h.registerVerified(A);
    const strip = (r: { status: number; body: unknown }) => {
      const { error } = r.body as { error: { code: string; message: string } };
      return [r.status, error.code, error.message];
    };
    const wrong = await h.login(h.client(), A, 'Wrong-Password-1');
    const unknown = await h.login(h.client(), 'nobody@example.tn');
    expect(strip(wrong)).toEqual(strip(unknown));
  });

  it('blocks brute force even once the right password is found', async () => {
    await h.registerVerified(A);
    const statuses = await Promise.all(
      Array.from({ length: 10 }, () => h.login(h.client(), A, 'Wrong-Password-1')),
    );
    expect(statuses.every((r) => r.status === 401)).toBe(true);
    const blocked = await h.login(h.client(), A);
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
  });
});

describe('second factor', () => {
  it('keeps the TOTP secret and recovery codes unreadable in the database', async () => {
    const { secret, recoveryCodes } = await h.enrol(A);
    const dump = JSON.stringify([
      await h.db.user.findMany({ omit: { totpLastUsedStep: true } }),
      await h.db.recoveryCode.findMany(),
    ]);
    expect(dump).toContain('v1.t1.');
    for (const value of [secret, PASSWORD, ...recoveryCodes]) expect(dump).not.toContain(value);
    expect(dump).toContain('$argon2id$');
  });

  it('refuses a replayed code, also when requests race', async () => {
    const user = await h.enrol(A);
    const clients = [h.client(), h.client(), h.client()];
    for (const c of clients) await h.login(c, A);
    const code = await user.code();
    const statuses = (
      await Promise.all(clients.map((c) => c.post('/auth/2fa/verify', { code })))
    ).map((r) => r.status);
    expect(statuses.sort()).toEqual([200, 401, 401]);
    const later = h.client();
    await h.login(later, A);
    expect(codeOf(await later.post('/auth/2fa/verify', { code }))).toBe('TOTP_INVALID');
  });

  it('ends the pending session after five wrong codes', async () => {
    const user = await h.enrol(A);
    const c = h.client();
    await h.login(c, A);
    const right = await user.code();
    const wrong = right === '000000' ? '000001' : '000000';
    for (let i = 0; i < 5; i += 1) {
      expect(codeOf(await c.post('/auth/2fa/verify', { code: wrong }))).toBe('TOTP_INVALID');
    }
    expect((await c.post('/auth/2fa/verify', { code: right })).status).toBe(401);
    expect(await stageOf(c)).toBe('ANONYMOUS');
  });

  it('limits wrong codes across sessions', async () => {
    await h.enrol(A);
    let limited = false;
    for (let session = 0; session < 5 && !limited; session += 1) {
      const c = h.client();
      await h.login(c, A);
      const results = [];
      for (let i = 0; i < 5; i += 1) {
        results.push((await c.post('/auth/2fa/verify', { code: '000000' })).status);
      }
      limited = results.includes(429);
    }
    expect(limited).toBe(true);
  });

  it('accepts each recovery code once, also when requests race', async () => {
    const user = await h.enrol(A);
    const recoveryCode = user.recoveryCodes[0]!.toLowerCase().replaceAll('-', ' ');
    const clients = [h.client(), h.client()];
    for (const c of clients) await h.login(c, A);
    const responses = await Promise.all(
      clients.map((c) => c.post('/auth/recovery', { recoveryCode })),
    );
    expect(responses.map((r) => r.status).sort()).toEqual([200, 401]);
    const winner = responses.find((r) => r.status === 200)!.body as RecoveryResponse;
    expect(winner).toMatchObject({ stage: 'FULL', remainingRecoveryCodes: 9 });
    await h.background.idle();
    expect(h.mails.at(-1)?.subject).toBe('Alerte de sécurité');
  });

  it('does not accept another user’s recovery code', async () => {
    const other = await h.enrol('bilel@example.tn');
    await h.enrol(A);
    const c = h.client();
    await h.login(c, A);
    const response = await c.post('/auth/recovery', { recoveryCode: other.recoveryCodes[0] });
    expect(codeOf(response)).toBe('TOTP_INVALID');
  });

  it('replaces recovery codes only with both factors', async () => {
    const user = await h.enrol(A);
    const path = '/auth/recovery-codes/regenerate';
    const wrong = { password: 'Wrong-Password-1', code: await user.code() };
    expect((await user.client.post(path, wrong)).status).toBe(401);
    const response = await user.client.post(path, { password: PASSWORD, code: await user.code() });
    const { recoveryCodes } = response.body as { recoveryCodes: string[] };
    expect(recoveryCodes).toHaveLength(10);
    const c = h.client();
    await h.login(c, A);
    expect((await c.post('/auth/recovery', { recoveryCode: user.recoveryCodes[1] })).status).toBe(
      401,
    );
    expect((await c.post('/auth/recovery', { recoveryCode: recoveryCodes[1] })).status).toBe(200);
  });
});

describe('sessions', () => {
  it('uses a strict cookie and stores only a hash', async () => {
    await h.registerVerified(A);
    const c = h.client();
    const response = await h.login(c, A);
    const header = response.get('Set-Cookie')![0]!;
    for (const attribute of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) {
      expect(header).toContain(attribute);
    }
    expect(header).toMatch(new RegExp(`^${COOKIE}=`));
    expect(header).not.toContain('Domain');
    expect(response.text).not.toContain(c.cookie);
    expect(JSON.stringify(await h.db.session.findMany())).not.toContain(c.cookie);
  });

  it('rotates at every step and kills the previous session', async () => {
    const user = await h.enrol(A);
    const c = h.client();
    await h.login(c, A);
    const pending = c.fork();
    await c.post('/auth/2fa/verify', { code: await user.code() });
    expect(c.cookie).not.toBe(pending.cookie);
    expect(await stageOf(pending)).toBe('ANONYMOUS');
    const full = c.fork();
    await h.login(c, A);
    expect(await stageOf(full)).toBe('ANONYMOUS');
  });

  it('never adopts a token chosen by the client', async () => {
    await h.registerVerified(A);
    const c = h.client();
    c.cookie = 'x'.repeat(43);
    const planted = c.fork();
    await h.login(c, A);
    expect(c.cookie).not.toBe(planted.cookie);
    expect(await stageOf(planted)).toBe('ANONYMOUS');
  });

  it.each([
    ['expired', { expiresAt: past() }],
    ['idle', { lastSeenAt: new Date(Date.now() - 31 * 60_000) }],
    ['revoked', { revokedAt: past() }],
  ])('refuses an %s session', async (_name, data) => {
    const { client } = await h.enrol(A);
    await h.db.session.updateMany({ data });
    expect(await privateAccess(client)).toEqual([401, 'UNAUTHENTICATED']);
  });

  it('logs out on the server, not only in the browser', async () => {
    const { client } = await h.enrol(A);
    const stolen = client.fork();
    expect((await client.post('/auth/logout')).status).toBe(204);
    expect(client.cookie).toBeUndefined();
    expect(await privateAccess(stolen)).toEqual([401, 'UNAUTHENTICATED']);
  });
});

describe('password changes', () => {
  const next = 'Approche-Finale-3381';

  it('ends every other session', async () => {
    const user = await h.enrol(A);
    const other = h.client();
    await h.login(other, A);
    await other.post('/auth/2fa/verify', { code: await user.code() });
    await h.forgetTotpStep(A);
    const old = user.client.fork();

    const change = (code: string) =>
      user.client.post('/auth/password/change', { password: PASSWORD, code, newPassword: next });
    expect((await change('000000')).status).toBe(401);
    expect((await change(await user.code())).status).toBe(200);
    expect(await privateAccess(user.client)).toEqual([200, undefined]);
    expect(await stageOf(old)).toBe('ANONYMOUS');
    expect(await stageOf(other)).toBe('ANONYMOUS');
    expect((await h.login(h.client(), A)).status).toBe(401);
    expect((await h.login(h.client(), A, next)).status).toBe(200);
  });

  it('resets by email once, without bypassing 2FA', async () => {
    const user = await h.enrol(A);
    const c = h.client();
    const forgot = (email: string) => c.post('/auth/password/forgot', { email });
    const [known, unknown] = [await forgot(A), await forgot('nobody@example.tn')];
    expect([known.status, known.text]).toEqual([unknown.status, unknown.text]);

    const token = await h.lastToken(A);
    const reset = (newPassword: string) => c.post('/auth/password/reset', { token, newPassword });
    expect((await reset('Password2024!')).status).toBe(400);
    expect((await reset(next)).status).toBe(204);
    expect(codeOf(await reset(next))).toBe('TOKEN_INVALID');
    expect(c.cookie).toBeUndefined();
    expect(await stageOf(user.client)).toBe('ANONYMOUS');
    expect((await h.login(c, A, next)).body).toMatchObject({ stage: 'PENDING_2FA' });
  });
});

describe('CSRF', () => {
  it('refuses mutations with a missing, wrong or foreign token', async () => {
    const { client } = await h.enrol(A);
    const other = await h.enrol('bilel@example.tn');
    const patch = (headers: Record<string, string>) =>
      client.send('patch', '/users/me', { displayName: 'X' }, headers);
    for (const token of ['', 'wrong', other.client.csrf!]) {
      const response = await patch({ 'X-CSRF-Token': token });
      expect([response.status, codeOf(response)]).toEqual([403, 'CSRF_REJECTED']);
    }
    expect((await patch({})).status).toBe(200);
  });

  it.each([
    ['another site', 'https://evil.example'],
    ['a sibling host', 'https://sub.atc.example'],
    ['an opaque origin', 'null'],
    ['no origin', ''],
  ])('refuses mutations from %s, even before login', async (_name, origin) => {
    await h.registerVerified(A);
    const response = await h
      .client()
      .post('/auth/login', { email: A, password: PASSWORD }, { Origin: origin });
    expect([response.status, codeOf(response)]).toEqual([403, 'CSRF_REJECTED']);
  });
});

describe('sensitive data', () => {
  it('never reaches the logs during a full journey', async () => {
    const user = await h.enrol(A);
    const verification = await h.lastToken(A);
    const { client } = user;
    await h.login(h.client(), A, 'Wrong-Password-1');
    await client.post('/auth/password/forgot', { email: A });
    const reset = await h.lastToken(A);
    const logs = h.logs.join('');
    expect(logs).toContain('/api/v1/auth/login');
    const secrets = [
      A,
      PASSWORD,
      'Wrong-Password-1',
      user.secret,
      verification,
      reset,
      client.cookie!,
      client.csrf!,
      ...user.recoveryCodes,
    ];
    for (const secret of secrets) expect(logs).not.toContain(secret);
  });

  it('keeps an anonymised security journal', async () => {
    const user = await h.enrol(A);
    await h.login(h.client(), A, 'Wrong-Password-1');
    const { id } = await h.db.user.findUniqueOrThrow({ where: { email: user.email } });
    const events = await h.db.authEvent.findMany({ where: { userId: id } });
    expect(events.map((e) => e.type)).toEqual(
      expect.arrayContaining(['EMAIL_VERIFIED', 'TOTP_ENABLED', 'LOGIN_COMPLETED', 'LOGIN_FAILED']),
    );
    expect(JSON.stringify(events)).not.toMatch(/127\.0\.0\.1/);
  });
});

describe('maintenance', () => {
  it('purges expired data and abandoned registrations only', async () => {
    const user = await h.enrol(A);
    const old = new Date(Date.now() - 8 * 86_400_000);
    await h.register('abandoned@example.tn');
    await h.register('returning@example.tn');
    await h.db.user.updateMany({ data: { createdAt: old } });
    await h.db.verificationToken.updateMany({
      where: { user: { email: 'abandoned@example.tn' } },
      data: { expiresAt: past() },
    });
    await purgeExpired(h.db);
    const emails = (await h.db.user.findMany()).map((u) => u.email).sort();
    expect(emails).toEqual([A, 'returning@example.tn']);
    expect(await stageOf(user.client)).toBe('FULL');
  });
});
