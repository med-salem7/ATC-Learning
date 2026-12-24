import {
  changePasswordSchema,
  emailOnlySchema,
  loginSchema,
  reauthenticationSchema,
  recoverySchema,
  type RecoveryCodesResponse,
  type RecoveryResponse,
  registerSchema,
  resetPasswordSchema,
  type SessionResponse,
  totpSchema,
  type TotpSetupResponse,
  type TotpVerifyResponse,
  verifyEmailSchema,
} from '@atc/shared';
import { type Response, Router } from 'express';
import { authOf, type SessionCookie } from '../../middleware/auth.js';
import { validate } from '../../utils/validate.js';
import type { AuthService } from './auth.service.js';
import type { IssuedSession } from './session.service.js';

export function authRoutes(service: AuthService, cookie: SessionCookie): Router {
  const router = Router();

  const openSession = (res: Response, session: IssuedSession): SessionResponse => {
    cookie.write(res, session);
    return { stage: session.stage, csrfToken: session.csrfToken };
  };

  router.get('/session', (req, res) => {
    const body: SessionResponse = {
      stage: req.auth?.stage ?? 'ANONYMOUS',
      csrfToken: req.auth?.csrfToken ?? null,
    };
    res.json(body);
  });

  router.post('/register', async (req, res) => {
    const { email, password } = validate(registerSchema, req.body);
    await service.register(email, password, req.ip);
    res.status(202).end();
  });

  router.post('/verify-email', async (req, res) => {
    const { token, password } = validate(verifyEmailSchema, req.body);
    await service.verifyEmail(token, password, req.ip);
    res.status(204).end();
  });

  router.post('/resend-verification', async (req, res) => {
    const { email } = validate(emailOnlySchema, req.body);
    await service.requestLink('EMAIL_VERIFY', email, req.ip);
    res.status(202).end();
  });

  router.post('/login', async (req, res) => {
    const { email, password } = validate(loginSchema, req.body);
    res.json(openSession(res, await service.login(email, password, req.ip, req.auth)));
  });

  router.post('/2fa/setup', async (req, res) => {
    const auth = authOf(req, 'PENDING_2FA_SETUP');
    const body: TotpSetupResponse = await service.setupTotp(auth);
    res.json(body);
  });

  router.post('/2fa/verify', async (req, res) => {
    const auth = authOf(req, 'PENDING_2FA_SETUP', 'PENDING_2FA');
    const { code } = validate(totpSchema, req.body);
    let body: TotpVerifyResponse;
    if (auth.stage === 'PENDING_2FA_SETUP') {
      const { recoveryCodes, session } = await service.activateTotp(auth, code, req.ip);
      body = { ...openSession(res, session), recoveryCodes };
    } else {
      body = openSession(res, await service.loginWithTotp(auth, code, req.ip));
    }
    res.json(body);
  });

  router.post('/recovery', async (req, res) => {
    const auth = authOf(req, 'PENDING_2FA');
    const { recoveryCode } = validate(recoverySchema, req.body);
    const { remaining, session } = await service.loginWithRecoveryCode(auth, recoveryCode, req.ip);
    const body: RecoveryResponse = {
      ...openSession(res, session),
      remainingRecoveryCodes: remaining,
    };
    res.json(body);
  });

  router.post('/logout', async (req, res) => {
    await service.logout(authOf(req, 'PENDING_2FA_SETUP', 'PENDING_2FA', 'FULL'), req.ip);
    cookie.clear(res);
    res.status(204).end();
  });

  router.post('/password/forgot', async (req, res) => {
    const { email } = validate(emailOnlySchema, req.body);
    await service.requestLink('PASSWORD_RESET', email, req.ip);
    res.status(202).end();
  });

  router.post('/password/reset', async (req, res) => {
    const { token, newPassword } = validate(resetPasswordSchema, req.body);
    await service.resetPassword(token, newPassword, req.ip);
    res.status(204).end();
  });

  router.post('/password/change', async (req, res) => {
    const { userId } = authOf(req, 'FULL');
    const input = validate(changePasswordSchema, req.body);
    res.json(openSession(res, await service.changePassword(userId, input, req.ip)));
  });

  router.post('/recovery-codes/regenerate', async (req, res) => {
    const { userId } = authOf(req, 'FULL');
    const input = validate(reauthenticationSchema, req.body);
    const body: RecoveryCodesResponse = {
      recoveryCodes: await service.regenerateRecoveryCodes(userId, input, req.ip),
    };
    res.json(body);
  });

  return router;
}
