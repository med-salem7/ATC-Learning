import { i18n } from '../i18n';

const TIME_ZONE = 'Africa/Tunis';

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat(i18n.language, { dateStyle: 'long', timeZone: TIME_ZONE }).format(
    new Date(iso),
  );

export const formatDay = (date: string) =>
  new Intl.DateTimeFormat(i18n.language, {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));

/** The last `count` local dates, oldest first, as YYYY-MM-DD. */
export function lastDays(count: number, now = new Date()): string[] {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now);
  const end = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: count }, (_, i) =>
    new Date(end - (count - 1 - i) * 86_400_000).toISOString().slice(0, 10),
  );
}

export const percentOf = (value: number, max: number) =>
  max > 0 ? Math.round((value / max) * 100) : 0;
