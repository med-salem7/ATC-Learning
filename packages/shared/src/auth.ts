import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

/** Composition rules only; the server also rejects common and compromised passwords. */
export const newPasswordSchema = z
  .string()
  .min(12)
  .max(128)
  .regex(/\p{Lu}/u, 'must contain an uppercase letter')
  .regex(/\p{Ll}/u, 'must contain a lowercase letter')
  .regex(/\p{Nd}/u, 'must contain a number')
  .regex(/[^\p{L}\p{N}\s]/u, 'must contain a special character');

/** Existing passwords are only bounded, so that policy changes never lock anyone out. */
const currentPasswordSchema = z.string().min(1).max(128);
const tokenSchema = z.string().regex(/^[\w-]{43}$/);
export const totpCodeSchema = z.string().regex(/^\d{6}$/);

export const registerSchema = z.strictObject({ email: emailSchema, password: newPasswordSchema });
export const emailOnlySchema = z.strictObject({ email: emailSchema });
export const verifyEmailSchema = z.strictObject({
  token: tokenSchema,
  password: currentPasswordSchema,
});
export const loginSchema = z.strictObject({ email: emailSchema, password: currentPasswordSchema });
export const totpSchema = z.strictObject({ code: totpCodeSchema });
export const recoverySchema = z.strictObject({ recoveryCode: z.string().min(16).max(40) });
export const resetPasswordSchema = z.strictObject({
  token: tokenSchema,
  newPassword: newPasswordSchema,
});
/** Sensitive changes require both factors again. */
export const reauthenticationSchema = z.strictObject({
  password: currentPasswordSchema,
  code: totpCodeSchema,
});
export const changePasswordSchema = reauthenticationSchema.extend({
  newPassword: newPasswordSchema,
});

export const sessionStageSchema = z.enum(['PENDING_2FA_SETUP', 'PENDING_2FA', 'FULL']);
export type SessionStage = z.infer<typeof sessionStageSchema>;

export const sessionResponseSchema = z.object({
  stage: z.enum(['ANONYMOUS', ...sessionStageSchema.options]),
  /** Send back as X-CSRF-Token on every mutation. Null when anonymous. */
  csrfToken: z.string().nullable(),
});
export type SessionResponse = z.infer<typeof sessionResponseSchema>;

export const totpSetupResponseSchema = z.object({
  qrCodeDataUrl: z.string(),
  manualKey: z.string(),
});
export type TotpSetupResponse = z.infer<typeof totpSetupResponseSchema>;

/** Recovery codes are present only at 2FA activation: the one time they are shown. */
export const totpVerifyResponseSchema = sessionResponseSchema.extend({
  recoveryCodes: z.array(z.string()).optional(),
});
export type TotpVerifyResponse = z.infer<typeof totpVerifyResponseSchema>;

export const recoveryResponseSchema = sessionResponseSchema.extend({
  remainingRecoveryCodes: z.number().int(),
});
export type RecoveryResponse = z.infer<typeof recoveryResponseSchema>;

export const recoveryCodesResponseSchema = z.object({ recoveryCodes: z.array(z.string()) });
export type RecoveryCodesResponse = z.infer<typeof recoveryCodesResponseSchema>;
