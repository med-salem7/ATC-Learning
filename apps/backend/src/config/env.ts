import { isAbsolute } from 'node:path';
import { z } from 'zod';

const postgresUrl = z.url({ protocol: /^postgres(ql)?$/ });

const hmacKey = z.string().transform((value, context) => {
  const key = Buffer.from(value, 'base64');
  if (key.length === 32) return key;
  context.addIssue({ code: 'custom', message: 'must be 32 bytes encoded in base64' });
  return z.NEVER;
});

/** `id:base64key[,id:base64key]`. The first key encrypts; all of them decrypt. */
const encryptionKeys = z.string().transform((value, context) => {
  const keys = value.split(',').map((entry) => {
    const [id = '', key = ''] = entry.trim().split(':');
    return { id, key: Buffer.from(key, 'base64') };
  });
  const ids = new Set(keys.map(({ id }) => id));
  if (
    ids.size !== keys.length ||
    keys.some((k) => !/^\w{1,16}$/.test(k.id) || k.key.length !== 32)
  ) {
    context.addIssue({
      code: 'custom',
      message: 'must be id:base64 pairs with unique ids and 32-byte keys',
    });
    return z.NEVER;
  }
  return keys;
});

/** Links in emails open accounts. Plain smtp:// silently falls back to an unencrypted connection. */
function sendsMailEncrypted(value: string): boolean {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return (
    (url.searchParams.get('tls.rejectUnauthorized') ?? 'true') === 'true' &&
    (url.protocol === 'smtps:' || url.searchParams.get('requireTLS') === 'true')
  );
}

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']),
    HOST: z.string().min(1).default('127.0.0.1'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    APP_ORIGIN: z
      .url({ protocol: /^https?$/ })
      .refine((value) => URL.canParse(value) && new URL(value).origin === value, {
        message: 'must be an origin only, without path or trailing slash',
      }),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
    DATABASE_URL: postgresUrl,
    TOTP_ENCRYPTION_KEYS: encryptionKeys,
    HMAC_KEY: hmacKey,
    SMTP_URL: z.url({ protocol: /^smtps?$/ }),
    MAIL_FROM: z.string().min(3),
    UPLOAD_DIR: z.string().refine(isAbsolute, { message: 'must be an absolute path' }),
  })
  .refine((env) => env.NODE_ENV !== 'production' || env.APP_ORIGIN.startsWith('https://'), {
    path: ['APP_ORIGIN'],
    message: 'must use https in production',
  })
  // The server itself never speaks https, so a proxy is always in front. Without this, every
  // student would share the proxy's address and its rate limits.
  .refine((env) => env.NODE_ENV !== 'production' || env.TRUST_PROXY_HOPS > 0, {
    path: ['TRUST_PROXY_HOPS'],
    message: 'must be at least 1 in production',
  })
  .refine((env) => env.NODE_ENV !== 'production' || sendsMailEncrypted(env.SMTP_URL), {
    path: ['SMTP_URL'],
    message: 'must be smtps://, or smtp:// with ?requireTLS=true, in production',
  })
  .refine((env) => env.TOTP_ENCRYPTION_KEYS.every(({ key }) => !key.equals(env.HMAC_KEY)), {
    path: ['HMAC_KEY'],
    message: 'must differ from the encryption keys',
  });

export type Env = z.infer<typeof envSchema>;

/** Error text names variables and rules only, never the received values. */
export function loadEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(source);
  if (result.success) return result.data;
  const details = result.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  throw new Error(`Invalid environment configuration:\n${details}`);
}
