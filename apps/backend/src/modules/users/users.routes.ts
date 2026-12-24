import {
  AVATAR_MAX_BYTES,
  AVATAR_TYPES,
  reauthenticationSchema,
  updateUserSchema,
  type UserResponse,
} from '@atc/shared';
import { raw, Router } from 'express';
import type { Database } from '../../database/client.js';
import { authOf, type SessionCookie } from '../../middleware/auth.js';
import type { AvatarStorage } from '../../services/avatar-storage.js';
import type { RateLimiter } from '../../services/rate-limiter.js';
import { AppError } from '../../utils/app-error.js';
import { validate } from '../../utils/validate.js';
import type { AuthService } from '../auth/auth.service.js';

/** Explicit list: a new column stays private until someone adds it here. */
const PUBLIC_FIELDS = {
  id: true,
  email: true,
  displayName: true,
  locale: true,
  avatarKey: true,
  createdAt: true,
} as const;

interface UsersDependencies {
  db: Database;
  auth: AuthService;
  cookie: SessionCookie;
  avatars: AvatarStorage;
  limiter: RateLimiter;
}

/** There is no route taking a user id: the owner is always the session's user. */
export function usersRoutes({ db, auth, cookie, avatars, limiter }: UsersDependencies): Router {
  const router = Router();

  const toResponse = ({
    avatarKey,
    createdAt,
    ...user
  }: Omit<UserResponse, 'createdAt' | 'avatarUrl'> & {
    avatarKey: string | null;
    createdAt: Date;
  }): UserResponse => ({
    ...user,
    avatarUrl: avatarKey && `/api/v1/users/me/avatar?v=${avatarKey.slice(0, 8)}`,
    createdAt: createdAt.toISOString(),
  });

  const avatarKeyOf = async (userId: string) =>
    (await db.user.findUniqueOrThrow({ where: { id: userId }, select: { avatarKey: true } }))
      .avatarKey;

  /** Swaps the key atomically, then deletes the picture it replaced. */
  async function replaceAvatar(userId: string, avatarKey: string | null): Promise<void> {
    const previous = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
      const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
      await tx.user.update({ where: { id: userId }, data: { avatarKey } });
      return user.avatarKey;
    });
    if (previous) await avatars.remove(previous);
  }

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
    const input = validate(reauthenticationSchema, req.body);
    const avatarKey = await auth.deleteAccount(userId, input, req.ip);
    if (avatarKey) await avatars.remove(avatarKey);
    cookie.clear(res);
    res.status(204).end();
  });

  // The picture is the raw request body, so no file name ever reaches the server.
  router.post(
    '/me/avatar',
    raw({ type: AVATAR_TYPES, limit: AVATAR_MAX_BYTES }),
    async (req, res) => {
      const { userId } = authOf(req, 'FULL');
      await limiter.consume('avatar:user', userId);
      if (!Buffer.isBuffer(req.body)) {
        throw new AppError(400, 'VALIDATION_FAILED', 'The image is not acceptable.', {
          file: ['must be a valid JPEG, PNG or WebP image'],
        });
      }
      const avatarKey = await avatars.save(req.body);
      try {
        await replaceAvatar(userId, avatarKey);
      } catch (error) {
        // Typically the account was deleted meanwhile: its picture must not stay behind.
        await avatars.remove(avatarKey);
        throw error;
      }
      const user = await db.user.findUniqueOrThrow({
        where: { id: userId },
        select: PUBLIC_FIELDS,
      });
      res.json(toResponse(user));
    },
  );

  router.get('/me/avatar', async (req, res) => {
    const avatarKey = await avatarKeyOf(authOf(req, 'FULL').userId);
    const image = avatarKey && (await avatars.read(avatarKey));
    if (!image) throw new AppError(404, 'NOT_FOUND', 'Resource not found.');
    res.type('image/webp').send(image);
  });

  router.delete('/me/avatar', async (req, res) => {
    await replaceAvatar(authOf(req, 'FULL').userId, null);
    res.status(204).end();
  });

  return router;
}
