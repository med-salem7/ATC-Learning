const DAY = 86_400_000;
const CYCLE = 28;
/** Annex 15, § 6.2.1: common dates every 28 days, including 8 November 2018. */
const REFERENCE = Date.UTC(2018, 10, 8);

const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

/** AIRAC effective date in force on a day (YYYY-MM-DD), or `offset` cycles before or after it. */
export function airacDate(day: string, offset = 0): string {
  const cycles = Math.floor((Date.parse(`${day}T00:00:00Z`) - REFERENCE) / DAY / CYCLE) + offset;
  return iso(REFERENCE + cycles * CYCLE * DAY);
}

export const isAiracDate = (day: string) => airacDate(day) === day;

/** A day in the same format, some days before or after. */
export const addDays = (day: string, days: number) =>
  iso(Date.parse(`${day}T00:00:00Z`) + days * DAY);
