import { describe, expect, it } from 'vitest';
import { NOTAMS } from '../src/features/documentation/notams';

const code = (id: string, item: string) =>
  NOTAMS.find((n) => n.id === id)?.lines.find((l) => l.item === item)?.code;

describe.each(NOTAMS)('simulated NOTAM $id', ({ id, lines }) => {
  const item = (name: string) => lines.find((l) => l.item === name)?.code;

  it('follows the ICAO format', () => {
    expect(item('N')).toMatch(/^[A-RU-Z]\d{4}\/\d\d NOTAM(N|[RC] [A-RU-Z]\d{4}\/\d\d)$/);
    expect(item('N')).toContain(id);
    expect(item('Q')).toMatch(
      /^[A-Z]{4}\/Q[A-Z]{4}\/(I|V|IV|K)\/[NBOMK]+\/[AEWK]+\/\d{3}\/\d{3}\/\d{4}[NS]\d{5}[EW]\d{3}$/,
    );
    expect(lines.map((l) => l.item).join('')).toMatch(/^NQABC?D?EF?G?$/);
  });

  it('has a coherent validity', () => {
    expect(item('B')).toMatch(/^\d{10}$/);
    if (item('N')?.includes('NOTAMC')) expect(item('C')).toBeUndefined();
    else expect(item('C')! > item('B')!).toBe(true);
  });

  it('is fictional and explained in both languages', () => {
    expect(item('Q')).toMatch(/^XXXX/);
    expect(item('A')).toMatch(/^XX/);
    for (const { meaning } of lines) {
      expect(meaning.fr).not.toBe('');
      expect(meaning.en).not.toBe('');
      expect(meaning.fr).not.toBe(meaning.en);
    }
  });
});

it('replaces and cancels only messages still in force', () => {
  expect(code('A0131/27', 'B')! < code('A0123/27', 'C')!).toBe(true);
  expect(code('A0150/27', 'B')! < code('A0131/27', 'C')!).toBe(true);
});
