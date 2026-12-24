import { reauthenticationSchema, updateUserSchema, type UserResponse } from '@atc/shared';
import { Router } from 'express';
import type { Database } from '../../database/client.js';
import { authOf, type SessionCookie } from '../../middleware/auth.js';
import { validate } from '../../utils/validate.js';
import type { AuthService } from '../auth/auth.service.js';

/** Explicit list: a new column stays private until someone adds it here. */
const PUBLIC_FIELDS = {
  id: true,
  email: true,
  displayName: true,
  locale: true,
  createdAt: true,
} as const;

/** There is no route taking a user id: the owner is always the session's user. */
export function usersRoutes(db: Database, auth: AuthService, cookie: SessionCookie): Router {
  const router = Router();
  const toResponse = (
    user: Omit<UserResponse, 'createdAt'> & { createdAt: Date },
  ): UserResponse => ({
    ...user,
    createdAt: user.createdAt.toISOString(),
  });

  router.get('/me', async (req, res) => {
    const { userId } = authOf(req, 'FULL');
    res.json(
      toResponse(await db.user.findUniqueOrThrow({ where: { id: userId }, select: PUBLIC_FIELDS })),
    );
  });

  router.patch('/me', async (req, res) => {
    const { userId } = authOf(req, 'FULL');
    const { displayName } = validate(updateUserSchema, req.body);
    const user = await db.user.update({
      where: { id: userId },
      data: { displayName },
      select: PUBLIC_FIELDS,
    });
    res.json(toResponse(user));
  });

  router.delete('/me', async (req, res) => {
    const { userId } = authOf(req, 'FULL');
    await auth.deleteAccount(userId, validate(reauthenticationSchema, req.body));
    cookie.clear(res);
    res.status(204).end();
  });

  return router;
}
