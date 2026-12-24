/**
 * Operator command for a student who lost both the authenticator and all recovery codes.
 * Verify their identity first: afterwards the password alone allows enrolling a new device.
 *
 *   npm run operator:reset-2fa -w @atc/backend -- student@example.org
 */
import { emailSchema } from '@atc/shared';
import { createDatabase } from '../database/client.js';

const email = emailSchema.safeParse(process.argv[2]);
const url = process.env.DATABASE_URL;
if (!email.success || !url) {
  process.stderr.write('Usage: reset-2fa <email>, with DATABASE_URL set\n');
  process.exit(2);
}

const db = createDatabase(url);
const found = await db.$transaction(async (tx) => {
  const user = await tx.user.findUnique({ where: { email: email.data } });
  if (!user) return false;
  await tx.user.update({
    where: { id: user.id },
    data: { totpEnabled: false, totpSecretEncrypted: null, totpLastUsedStep: null },
  });
  await tx.recoveryCode.deleteMany({ where: { userId: user.id } });
  await tx.session.deleteMany({ where: { userId: user.id } });
  await tx.authEvent.create({ data: { userId: user.id, type: 'TOTP_RESET_BY_OPERATOR' } });
  return true;
});
await db.$disconnect();
process.stdout.write(found ? '2FA reset; all sessions ended.\n' : 'No such account.\n');
process.exitCode = found ? 0 : 1;
