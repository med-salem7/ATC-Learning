import { z } from 'zod';

export const userResponseSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  displayName: z.string().nullable(),
  locale: z.string(),
  /** Changes with every new picture, so it can be cached. */
  avatarUrl: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
export type UserResponse = z.infer<typeof userResponseSchema>;

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const updateUserSchema = z.strictObject({
  displayName: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[^\p{C}<>]*$/u, 'contains forbidden characters')
    .nullable(),
});
