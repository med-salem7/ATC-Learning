import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';

/** 256 random bits, base64url (43 characters). */
export const randomToken = (): string => randomBytes(32).toString('base64url');

/** Sufficient for high-entropy tokens; never use for passwords. */
export const hashToken = (token: string): string =>
  createHash('sha256').update(token).digest('base64url');

export function safeEqual(a: string, b: string): boolean {
  const [left, right] = [Buffer.from(a), Buffer.from(b)];
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Keyed hash. `purpose` keeps values from one use meaningless in another. */
export type KeyedHash = (purpose: string, value: string) => string;

export const createKeyedHash =
  (key: Buffer): KeyedHash =>
  (purpose, value) =>
    createHmac('sha256', key).update(`${purpose}\0${value}`).digest('base64url');

export interface SecretBox {
  encrypt(plaintext: string, context: string): string;
  decrypt(envelope: string, context: string): string;
}

/** AES-256-GCM. `context` (the owner's id) is authenticated, so a value cannot be moved to another row. */
export function createSecretBox(keys: { id: string; key: Buffer }[]): SecretBox {
  return {
    encrypt(plaintext, context) {
      const active = keys[0];
      if (!active) throw new Error('No encryption key configured');
      const iv = randomBytes(12);
      const cipher = createCipheriv('aes-256-gcm', active.key, iv).setAAD(Buffer.from(context));
      const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
      const parts = [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString('base64url'));
      return ['v1', active.id, ...parts].join('.');
    },
    decrypt(envelope, context) {
      const [version, keyId, iv, tag, ciphertext] = envelope.split('.');
      const key = keys.find(({ id }) => id === keyId)?.key;
      if (version !== 'v1' || !key || !iv || !tag || !ciphertext) {
        throw new Error('Unreadable encrypted value');
      }
      const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'), {
        authTagLength: 16,
      })
        .setAAD(Buffer.from(context))
        .setAuthTag(Buffer.from(tag, 'base64url'));
      return Buffer.concat([
        decipher.update(Buffer.from(ciphertext, 'base64url')),
        decipher.final(),
      ]).toString('utf8');
    },
  };
}
