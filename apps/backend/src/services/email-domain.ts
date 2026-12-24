import { Resolver } from 'node:dns/promises';

export type EmailDomainCheck = (email: string) => Promise<boolean>;
type DnsLookups = Pick<Resolver, 'resolveMx' | 'resolve4' | 'resolve6'>;

const isDefinitive = (error: unknown) =>
  error instanceof Error &&
  'code' in error &&
  ['ENOTFOUND', 'ENODATA'].includes(String(error.code));

/**
 * False only when DNS definitively says the domain cannot receive mail. Timeouts count as
 * acceptable: the address still has to be verified by email.
 */
export function createEmailDomainCheck(
  dns: DnsLookups = new Resolver({ timeout: 2_000, tries: 1 }),
): EmailDomainCheck {
  return async (email) => {
    const domain = email.slice(email.lastIndexOf('@') + 1);
    try {
      const records = await dns.resolveMx(domain);
      // RFC 7505: a single "." exchange means "no mail here".
      return records.some(({ exchange }) => exchange !== '' && exchange !== '.');
    } catch (error) {
      if (!isDefinitive(error)) return true;
    }
    // RFC 5321: without MX records, mail goes to the domain's own address.
    const lookups = await Promise.allSettled([dns.resolve4(domain), dns.resolve6(domain)]);
    return lookups.some((r) => r.status === 'fulfilled' || !isDefinitive(r.reason));
  };
}
