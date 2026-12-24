import type { Database } from '../../database/client.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { BackgroundTasks } from '../../services/background.js';
import type { EmailDomainCheck } from '../../services/email-domain.js';
import type { SendMail } from '../../services/mailer.js';
import type { PasswordHasher } from '../../services/password-hasher.js';
import type { PasswordPolicy } from '../../services/password-policy.js';
import { ipSubject, type RateLimiter } from '../../services/rate-limiter.js';
import { AppError } from '../../utils/app-error.js';
import { hashToken, type KeyedHash, randomToken } from '../../utils/crypto.js';
import { createAuthEmails } from './auth-emails.js';
import type { AuthContext, IssuedSession, SessionService } from './session.service.js';
import type { TotpService } from './totp.service.js';

const HOUR = 60 * 60 * 1_000;
const TOKEN_LIFETIME = { EMAIL_VERIFY: 24 * HOUR, PASSWORD_RESET: HOUR };

type Tx = Prisma.TransactionClient;
type AuthEventType =
  | 'EMAIL_VERIFIED'
  | 'LOGIN_FAILED'
  | 'TOTP_ENABLED'
  | 'SECOND_FACTOR_FAILED'
  | 'REAUTHENTICATION_FAILED'
  | 'LOGIN_COMPLETED'
  | 'RECOVERY_CODE_USED'
  | 'RECOVERY_CODES_REPLACED'
  | 'PASSWORD_CHANGED'
  | 'PASSWORD_RESET'
  | 'LOGOUT';

export interface AuthServiceDependencies {
  appOrigin: string;
  db: Database;
  hasher: PasswordHasher;
  passwordPolicy: PasswordPolicy;
  emailDomainAcceptsMail: EmailDomainCheck;
  sendMail: SendMail;
  background: BackgroundTasks;
  limiter: RateLimiter;
  keyedHash: KeyedHash;
  sessions: SessionService;
  totp: TotpService;
}

const invalidCredentials = () =>
  new AppError(401, 'INVALID_CREDENTIALS', 'The credentials are incorrect.');
const invalidToken = () => new AppError(400, 'TOKEN_INVALID', 'The link is invalid or expired.');
const invalidSecondFactor = () => new AppError(401, 'TOTP_INVALID', 'The code is incorrect.');
const sessionEnded = () => new AppError(401, 'UNAUTHENTICATED', 'Authentication is required.');

export type AuthService = ReturnType<typeof createAuthService>;

export function createAuthService(deps: AuthServiceDependencies) {
  const { db, hasher, limiter, sessions, totp, background, sendMail, keyedHash } = deps;
  const emails = createAuthEmails(deps.appOrigin);

  const record = (tx: Tx, type: AuthEventType, userId: string, ip: string | undefined) =>
    tx.authEvent.create({ data: { type, userId, ipHash: keyedHash('ip', ipSubject(ip)) } });

  /** Only the newest link of each kind works. */
  async function createLinkToken(
    tx: Tx,
    userId: string,
    purpose: keyof typeof TOKEN_LIFETIME,
  ): Promise<string> {
    const token = randomToken();
    await tx.verificationToken.deleteMany({ where: { userId, purpose } });
    await tx.verificationToken.create({
      data: {
        userId,
        purpose,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + TOKEN_LIFETIME[purpose]),
      },
    });
    return token;
  }

  async function findLinkToken(token: string, purpose: keyof typeof TOKEN_LIFETIME) {
    const found = await db.verificationToken.findFirst({
      where: { tokenHash: hashToken(token), purpose, usedAt: null, expiresAt: { gt: new Date() } },
      include: { user: true },
    });
    if (!found) throw invalidToken();
    return found;
  }

  async function useLinkToken(tx: Tx, id: string): Promise<void> {
    const { count } = await tx.verificationToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (count !== 1) throw invalidToken();
  }

  /**
   * Makes opening a session and changing the password wait for each other. Without it, a login
   * finishing during a password reset would leave a session that the reset did not end.
   * Fails if the password is no longer the one the caller checked.
   */
  async function lockUser(tx: Tx, userId: string, checkedHash?: string): Promise<void> {
    const [user] = await tx.$queryRaw<{ password_hash: string }[]>`
      SELECT password_hash FROM users WHERE id = ${userId}::uuid FOR NO KEY UPDATE`;
    if (!user) throw sessionEnded();
    if (checkedHash !== undefined && user.password_hash !== checkedHash) throw invalidCredentials();
  }

  /** Runs one second-factor attempt under the per-session and per-user limits. */
  async function completeLogin<T>(
    auth: AuthContext,
    ip: string | undefined,
    checkFactor: (tx: Tx) => Promise<T | undefined>,
  ): Promise<{ result: T; session: IssuedSession }> {
    await limiter.consume('second-factor:user', auth.userId);
    const { remaining } = await limiter.consume('second-factor:session', auth.sessionId);

    const outcome = await db.$transaction(async (tx) => {
      await lockUser(tx, auth.userId);
      const result = await checkFactor(tx);
      if (result === undefined) return undefined;
      if (!(await sessions.revoke(tx, auth.sessionId))) throw sessionEnded();
      await record(tx, 'LOGIN_COMPLETED', auth.userId, ip);
      return { result, session: await sessions.issue(tx, auth.userId, 'FULL') };
    });
    if (outcome) {
      await limiter.refund('second-factor:user', auth.userId);
      return outcome;
    }

    await record(db, 'SECOND_FACTOR_FAILED', auth.userId, ip);
    if (remaining === 0) await sessions.revoke(db, auth.sessionId);
    throw invalidSecondFactor();
  }

  /** Both factors again, for sensitive changes on an already open session. */
  async function reauthenticate(
    userId: string,
    { password, code }: { password: string; code: string },
    ip: string | undefined,
  ) {
    await limiter.consume('second-factor:user', userId);
    const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
    const passwordMatches = await hasher.verify(user.passwordHash, password);
    if (!passwordMatches || !(await totp.consumeCode(db, userId, code))) {
      await record(db, 'REAUTHENTICATION_FAILED', userId, ip);
      throw passwordMatches ? invalidSecondFactor() : invalidCredentials();
    }
    await limiter.refund('second-factor:user', userId);
    return user;
  }

  return {
    /** Says nothing about whether the address already has an account. */
    async register(email: string, password: string, ip: string | undefined): Promise<void> {
      await limiter.consume('register:ip', ipSubject(ip));
      await limiter.consume('register:email', email);
      await deps.passwordPolicy(password, email, 'password');
      if (!(await deps.emailDomainAcceptsMail(email))) {
        throw new AppError(400, 'VALIDATION_FAILED', 'The request is invalid.', {
          email: ['domain cannot receive email'],
        });
      }
      const passwordHash = await hasher.hash(password);

      const token = await db
        .$transaction(async (tx) => {
          const existing = await tx.user.findUnique({ where: { email } });
          if (existing?.emailVerified) return undefined;
          if (!existing) {
            const user = await tx.user.create({ data: { email, passwordHash } });
            return createLinkToken(tx, user.id, 'EMAIL_VERIFY');
          }
          // Nobody has proved ownership yet: the latest registration replaces the previous one.
          const { count } = await tx.user.updateMany({
            where: { id: existing.id, emailVerified: false },
            data: { passwordHash },
          });
          return count === 1 ? createLinkToken(tx, existing.id, 'EMAIL_VERIFY') : undefined;
        })
        .catch((error: unknown) => {
          // A simultaneous registration of the same address won; its email is on the way.
          if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
            return null;
          }
          throw error;
        });
      if (token === null) return;
      background.run('registration-email', () =>
        sendMail(token ? emails.verification(email, token) : emails.accountExists(email)),
      );
    },

    /**
     * Requires the password as well as the link. Otherwise someone could register another
     * person's address and gain a verified account as soon as that person clicked.
     */
    async verifyEmail(token: string, password: string, ip: string | undefined): Promise<void> {
      await limiter.consume('verify-email:ip', ipSubject(ip));
      const found = await findLinkToken(token, 'EMAIL_VERIFY');
      await limiter.consume('verify-email:token', found.id);
      if (!(await hasher.verify(found.user.passwordHash, password))) throw invalidCredentials();
      await db.$transaction(async (tx) => {
        await useLinkToken(tx, found.id);
        await tx.user.update({
          where: { id: found.userId },
          data: { emailVerified: true, emailVerifiedAt: new Date() },
        });
        await record(tx, 'EMAIL_VERIFIED', found.userId, ip);
      });
    },

    async requestLink(
      purpose: keyof typeof TOKEN_LIFETIME,
      email: string,
      ip: string | undefined,
    ): Promise<void> {
      await limiter.consume('mail-request:ip', ipSubject(ip));
      await limiter.consume('mail-request:email', `${purpose}:${email}`);
      background.run('link-email', async () => {
        const user = await db.user.findUnique({ where: { email } });
        if (!user || user.emailVerified !== (purpose === 'PASSWORD_RESET')) return;
        const token = await db.$transaction((tx) => createLinkToken(tx, user.id, purpose));
        const compose = purpose === 'PASSWORD_RESET' ? emails.passwordReset : emails.verification;
        await sendMail(compose(email, token));
      });
    },

    async login(
      email: string,
      password: string,
      ip: string | undefined,
      previous: AuthContext | undefined,
    ): Promise<IssuedSession> {
      const pair = `${email} ${ipSubject(ip)}`;
      await limiter.consume('login:ip', ipSubject(ip));
      await limiter.consume('login:email-ip', pair);
      await limiter.consume('login:email', email);

      const user = await db.user.findUnique({ where: { email } });
      if (!(await hasher.verify(user?.passwordHash, password)) || !user) {
        // After the response: the extra write must not tell known addresses from unknown ones.
        if (user) background.run('login-journal', () => record(db, 'LOGIN_FAILED', user.id, ip));
        throw invalidCredentials();
      }
      await limiter.refund('login:email-ip', pair);
      await limiter.refund('login:email', email);
      // Only revealed to someone who knows the password.
      if (!user.emailVerified) {
        throw new AppError(403, 'EMAIL_NOT_VERIFIED', 'The email address is not verified.');
      }
      return db.$transaction(async (tx) => {
        await lockUser(tx, user.id, user.passwordHash);
        if (previous) await sessions.revoke(tx, previous.sessionId);
        return sessions.issue(tx, user.id, user.totpEnabled ? 'PENDING_2FA' : 'PENDING_2FA_SETUP');
      });
    },

    async setupTotp(auth: AuthContext) {
      const user = await db.user.findUniqueOrThrow({ where: { id: auth.userId } });
      const setup = await totp.beginSetup(user.id, user.email);
      if (!setup) throw new AppError(403, 'FORBIDDEN', '2FA is already active.');
      return setup;
    },

    /** Activates 2FA with the first valid code and returns the recovery codes, once. */
    async activateTotp(auth: AuthContext, code: string, ip: string | undefined) {
      const { result, session } = await completeLogin(auth, ip, async (tx) => {
        if (!(await totp.consumeCode(tx, auth.userId, code))) return undefined;
        const { count } = await tx.user.updateMany({
          where: { id: auth.userId, totpEnabled: false },
          data: { totpEnabled: true },
        });
        if (count !== 1) throw new AppError(403, 'FORBIDDEN', '2FA is already active.');
        await record(tx, 'TOTP_ENABLED', auth.userId, ip);
        return totp.replaceRecoveryCodes(tx, auth.userId);
      });
      return { recoveryCodes: result, session };
    },

    async loginWithTotp(auth: AuthContext, code: string, ip: string | undefined) {
      const { session } = await completeLogin(auth, ip, async (tx) =>
        (await totp.consumeCode(tx, auth.userId, code)) ? true : undefined,
      );
      return session;
    },

    async loginWithRecoveryCode(auth: AuthContext, code: string, ip: string | undefined) {
      const { result, session } = await completeLogin(auth, ip, async (tx) => {
        if (!(await totp.consumeRecoveryCode(tx, auth.userId, code))) return undefined;
        await record(tx, 'RECOVERY_CODE_USED', auth.userId, ip);
        const remaining = await tx.recoveryCode.count({
          where: { userId: auth.userId, usedAt: null },
        });
        const { email } = await tx.user.findUniqueOrThrow({ where: { id: auth.userId } });
        return { remaining, email };
      });
      background.run('security-email', () =>
        sendMail(emails.securityNotice(result.email, 'recovery-code')),
      );
      return { remaining: result.remaining, session };
    },

    async logout(auth: AuthContext, ip: string | undefined): Promise<void> {
      await sessions.revoke(db, auth.sessionId);
      await record(db, 'LOGOUT', auth.userId, ip);
    },

    /** Ends every session; 2FA stays on, so the reset link alone never opens the account. */
    async resetPassword(token: string, newPassword: string, ip: string | undefined): Promise<void> {
      await limiter.consume('reset-password:ip', ipSubject(ip));
      const { id, user } = await findLinkToken(token, 'PASSWORD_RESET');
      await deps.passwordPolicy(newPassword, user.email, 'newPassword');
      const passwordHash = await hasher.hash(newPassword);
      await db.$transaction(async (tx) => {
        await useLinkToken(tx, id);
        await tx.user.update({ where: { id: user.id }, data: { passwordHash } });
        await sessions.revokeAll(tx, user.id);
        await record(tx, 'PASSWORD_RESET', user.id, ip);
      });
      background.run('security-email', () =>
        sendMail(emails.securityNotice(user.email, 'password')),
      );
    },

    /** Ends every session, including this one, and returns a fresh one. */
    async changePassword(
      userId: string,
      input: { password: string; code: string; newPassword: string },
      ip: string | undefined,
    ): Promise<IssuedSession> {
      const user = await reauthenticate(userId, input, ip);
      await deps.passwordPolicy(input.newPassword, user.email, 'newPassword');
      const passwordHash = await hasher.hash(input.newPassword);
      const session = await db.$transaction(async (tx) => {
        await lockUser(tx, userId, user.passwordHash);
        await tx.user.update({ where: { id: userId }, data: { passwordHash } });
        await tx.verificationToken.deleteMany({ where: { userId, purpose: 'PASSWORD_RESET' } });
        await sessions.revokeAll(tx, userId);
        await record(tx, 'PASSWORD_CHANGED', userId, ip);
        return sessions.issue(tx, userId, 'FULL');
      });
      background.run('security-email', () =>
        sendMail(emails.securityNotice(user.email, 'password')),
      );
      return session;
    },

    async regenerateRecoveryCodes(
      userId: string,
      input: { password: string; code: string },
      ip: string | undefined,
    ): Promise<string[]> {
      const user = await reauthenticate(userId, input, ip);
      const codes = await db.$transaction(async (tx) => {
        await lockUser(tx, userId, user.passwordHash);
        await record(tx, 'RECOVERY_CODES_REPLACED', userId, ip);
        return totp.replaceRecoveryCodes(tx, userId);
      });
      background.run('security-email', () =>
        sendMail(emails.securityNotice(user.email, 'new-codes')),
      );
      return codes;
    },

    /** Returns the key of the picture the account had at that moment, for deletion. */
    async deleteAccount(
      userId: string,
      input: { password: string; code: string },
      ip: string | undefined,
    ): Promise<string | null> {
      const { passwordHash } = await reauthenticate(userId, input, ip);
      return db.$transaction(async (tx) => {
        await lockUser(tx, userId, passwordHash);
        return (await tx.user.delete({ where: { id: userId } })).avatarKey;
      });
    },
  };
}
