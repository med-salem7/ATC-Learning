import { addDays, airacDate, documentStatus, isAiracDate } from '@atc/shared';
import { describe, expect, it } from 'vitest';

describe('AIRAC calendar', () => {
  it('contains the date given by Annex 15 and one every 28 days', () => {
    expect(isAiracDate('2018-11-08')).toBe(true);
    // 13 cycles are 364 days.
    expect(airacDate('2018-11-08', 13)).toBe('2019-11-07');
    expect(isAiracDate('2026-12-24')).toBe(true);
    expect(isAiracDate('2026-12-25')).toBe(false);
  });

  it('gives the date in force, before and after the reference', () => {
    expect(airacDate('2027-01-20')).toBe('2026-12-24');
    expect(airacDate('2027-01-21')).toBe('2027-01-21');
    expect(airacDate('2027-01-20', 1)).toBe('2027-01-21');
    expect(airacDate('2018-11-07')).toBe('2018-10-11');
  });

  it('counts days across months and leap years', () => {
    expect(addDays('2027-01-21', -42)).toBe('2026-12-10');
    expect(addDays('2028-02-28', 2)).toBe('2028-03-01');
  });
});

describe('document status', () => {
  const document = { verifiedOn: '2026-12-24', followsAirac: true, withdrawnOn: null };

  it.each([
    ['nobody read it', { ...document, verifiedOn: null }, '2026-12-24', 'UNVERIFIED'],
    ['it was read this cycle', document, '2027-01-20', 'VERIFIED'],
    ['a new cycle started', document, '2027-01-21', 'RECHECK'],
    ['it has no cycle', { ...document, followsAirac: false }, '2027-06-01', 'VERIFIED'],
    ['it will be withdrawn', { ...document, withdrawnOn: '2027-01-10' }, '2027-01-09', 'VERIFIED'],
    ['it is withdrawn', { ...document, withdrawnOn: '2027-01-10' }, '2027-01-10', 'OUTDATED'],
  ])('when %s', (_, source, today, status) => {
    expect(documentStatus(source, today)).toBe(status);
  });
});
