import { randomBytes } from 'node:crypto';
import type { TotpSetupResponse } from '@atc/shared';
import { generateSecret, generateURI, verify } from 'otplib';
import QRCode from 'qrcode';
import type { Database } from '../../database/client.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type { KeyedHash, SecretBox } from '../../utils/crypto.js';

const CODE_COUNT = 10;
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford base32: no I, L, O, U
/** Accept the neighbouring 30-second steps to absorb clock drift. */
const TOLERANCE_SECONDS = 30;

type Tx = Prisma.TransactionClient;

/** 16 characters of 5 bits: 80 random bits. */
function generateRecoveryCode(): string {
  const characters = [...randomBytes(16)].map((byte) => ALPHABET[byte % 32]).join('');
  return characters.match(/.{4}/g)!.join('-');
}

const normaliseRecoveryCode = (code: string) =>
  code.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');

export type TotpService = ReturnType<typeof createTotpService>;

export function createTotpService(db: Database, box: SecretBox, keyedHash: KeyedHash) {
  // The user id is included so equal codes of two users have unrelated hashes.
  const hashCode = (userId: string, code: string) =>
    keyedHash('recovery-code', `${userId}:${normaliseRecoveryCode(code)}`);

  return {
    /** Stores a new pending secret. Returns undefined once 2FA is active. */
    async beginSetup(userId: string, email: string): Promise<TotpSetupResponse | undefined> {
      const secret = generateSecret();
      const { count } = await db.user.updateMany({
        where: { id: userId, totpEnabled: false },
        data: { totpSecretEncrypted: box.encrypt(secret, userId), totpLastUsedStep: null },
      });
      if (count !== 1) return undefined;
      const uri = generateURI({ issuer: 'ATC-Learning', label: email, secret });
      return { qrCodeDataUrl: await QRCode.toDataURL(uri), manualKey: secret };
    },

    /** Checks a code and burns its time step, so that the same code cannot be used twice. */
    async consumeCode(tx: Tx, userId: string, code: string): Promise<boolean> {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { totpSecretEncrypted: true },
      });
      if (!user?.totpSecretEncrypted) return false;
      const result = await verify({
        secret: box.decrypt(user.totpSecretEncrypted, userId),
        token: code,
        epochTolerance: TOLERANCE_SECONDS,
      });
      if (!result.valid || !('timeStep' in result)) return false;
      const { count } = await tx.user.updateMany({
        where: {
          id: userId,
          totpSecretEncrypted: user.totpSecretEncrypted,
          OR: [{ totpLastUsedStep: null }, { totpLastUsedStep: { lt: result.timeStep } }],
        },
        data: { totpLastUsedStep: result.timeStep },
      });
      return count === 1;
    },

    /** Replaces all recovery codes. The plaintext exists only in the return value. */
    async replaceRecoveryCodes(tx: Tx, userId: string): Promise<string[]> {
      const codes = Array.from({ length: CODE_COUNT }, generateRecoveryCode);
      await tx.recoveryCode.deleteMany({ where: { userId } });
      await tx.recoveryCode.createMany({
        data: codes.map((code) => ({ userId, codeHash: hashCode(userId, code) })),
      });
      return codes;
    },

    async consumeRecoveryCode(tx: Tx, userId: string, code: string): Promise<boolean> {
      const { count } = await tx.recoveryCode.updateMany({
        where: { userId, codeHash: hashCode(userId, code), usedAt: null },
        data: { usedAt: new Date() },
      });
      return count === 1;
    },
  };
}
