import { describe, expect, it } from 'vitest';
import { createLogger } from '../../src/utils/logger.js';

function capture(log: (logger: ReturnType<typeof createLogger>) => void): string {
  let output = '';
  log(createLogger('info', { write: (line: string) => void (output += line) }));
  return output;
}

describe('logger', () => {
  it('redacts sensitive keys, including one level deep', () => {
    const output = capture((l) => l.info({ password: 'pw-1', user: { token: 'tk-2', id: 'u1' } }));
    expect(output).not.toMatch(/pw-1|tk-2/);
    expect(output).toContain('u1');
  });

  it('drops Prisma messages, which can contain query arguments', () => {
    const error = Object.assign(new Error('Invalid create({ email: "a@b.tn" })'), {
      name: 'PrismaClientKnownRequestError',
      code: 'P2002',
    });
    for (const output of [
      capture((l) => l.error({ err: error })),
      capture((l) => l.error(error)),
      capture((l) => l.error({ err: error }, 'Failed')),
    ]) {
      expect(output).toContain('P2002');
      expect(output).not.toContain('a@b.tn');
    }
  });

  it('masks addresses in other errors and drops their extra properties', () => {
    const error = Object.assign(new Error('Rejected: 550 <eleve@example.tn> unknown'), {
      code: 'EENVELOPE',
      rejected: ['eleve@example.tn'],
      response: 'token-in-response',
    });
    const output = capture((l) => l.error({ err: error }, 'Background task failed'));
    expect(output).toContain('EENVELOPE');
    expect(output).toContain('550 <[EMAIL]>');
    expect(output).not.toMatch(/eleve|token-in-response/);
  });
});
