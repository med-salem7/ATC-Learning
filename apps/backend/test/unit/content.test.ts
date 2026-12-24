import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { coverage, DEFAULT_CONTENT_DIR, loadContent, parseLesson } from '../../src/content/load.js';

const valid = (intro = 'Texte.') =>
  `---
topic: sujet
title: Titre
minutes: 10
resources: [{ citation: Référence, scope: ICAO }]
---
${[
  'OBJECTIVES',
  'INTRODUCTION',
  'EXPLANATION',
  'TERMINOLOGY',
  'EXAMPLE',
  'SUMMARY',
  'REVISION_QUESTIONS',
]
  .map((kind) => `## [${kind}] ${kind}\n${kind === 'INTRODUCTION' ? intro : 'Texte.'}\n`)
  .join('')}`;

describe('published content', () => {
  const content = loadContent(DEFAULT_CONTENT_DIR);

  it('covers the 24 subjects of the specification, each with a lesson and a quiz', () => {
    expect(content.structure.years.map((y) => y.subjects.length)).toEqual([7, 10, 7, 6]);
    expect(coverage(content)).toMatchObject({ subjectsWithoutLesson: [], subjectsWithoutQuiz: [] });
  });

  it('gives an edition for every date of verification', () => {
    const cited = content.lessons.flatMap((l) => l.resources).filter((r) => 'citation' in r);
    expect(cited.filter((r) => r.verifiedOn && !r.edition)).toEqual([]);
  });

  it('presents no part of the Tunisian AIP as verified, and no Tunisian document as reproducible', () => {
    const national = content.documents.filter((d) => d.scope === 'NATIONAL');
    expect(national.map((d) => d.part)).toEqual(
      expect.arrayContaining(['GEN', 'ENR', 'AD', 'AMDT', 'SUP', 'AIC', 'REGULATION']),
    );
    // Remove these lines, document by document, once someone has read the text itself.
    const aip = national.filter((d) => /^(aip|aic)-tunisie/.test(d.key));
    expect(aip).toHaveLength(6);
    expect(aip.filter((d) => d.verifiedOn || d.permission !== 'UNKNOWN')).toEqual([]);
    expect(national.filter((d) => d.permission === 'REDISTRIBUTE')).toEqual([]);
    const cited = content.lessons.flatMap((l) => l.resources).filter((r) => 'citation' in r);
    expect(cited.filter((r) => r.scope === 'NATIONAL' && r.verifiedOn)).toEqual([]);
  });

  it('offers the whole documentation module in French and English', () => {
    const module = content.structure.years.find((y) => y.number === 0)!;
    const topics = module.subjects.flatMap((s) => s.topics.map((topic) => topic.slug));
    const lessons = content.lessons.filter((l) => topics.includes(l.topic));
    expect(lessons).toHaveLength(10);
    expect(lessons.filter((l) => !l.english)).toEqual([]);
    const slugs = module.subjects.map((s) => s.slug);
    const questions = content.quizzes
      .filter((q) => slugs.includes(q.subject))
      .flatMap((q) => q.questions);
    expect(questions.length).toBeGreaterThan(30);
    expect(questions.filter((q) => !q.en)).toEqual([]);
  });

  it('marks what is missing about Tunisia in every lesson of the module that names it', () => {
    for (const lesson of content.lessons) {
      const body = lesson.sections.filter((s) => /NON VÉRIFIÉ/.test(s.body));
      expect(body.every((s) => s.requiresVerification)).toBe(true);
    }
  });
});

describe('lesson parser', () => {
  it('accepts a complete lesson', () => {
    expect(parseLesson('lecon', valid()).sections).toHaveLength(7);
  });

  it.each([
    ['raw HTML', valid('Bonjour <script>alert(1)</script>')],
    ['an HTML block', valid('<img src=x onerror=alert(1)>')],
    ['HTML in a table', valid('| A |\n| --- |\n| <b>x</b> |')],
    ['a javascript link', valid('[clic](javascript:alert(1))')],
    ['a javascript definition', valid('[clic][1]\n\n[1]: javascript:alert(1)')],
    ['an http link', valid('[clic](http://example.com)')],
    ['an image', valid('![x](https://example.com/x.png)')],
    ['an empty section', valid(' ')],
    ['a missing section', valid().replace(/## \[EXAMPLE\][^#]*/, '')],
    ['an unknown section', valid().replace('[EXAMPLE]', '[OTHER]')],
    ['an unknown option', valid().replace('[EXAMPLE]', '[EXAMPLE verifi]')],
    ['no reference', valid().replace(/resources: .*/, 'resources: []')],
    ['an unknown field', valid().replace('minutes: 10', 'minutes: 10\nextra: 1')],
  ])('refuses %s', (_, source) => {
    expect(() => parseLesson('lecon', source)).toThrow();
  });
});

describe('cross-checks', () => {
  let dir = '';
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'atc-content-'));
  });
  afterAll(() => rmSync(dir, { recursive: true }));

  it.each([
    ['an unknown topic', 'fr/lessons/x.md', valid(), /unknown topic/],
    [
      'an oversized draw',
      'fr/quizzes/x.yaml',
      'subject: mathematiques\ntitle: T\nfeedback: IMMEDIATE\ndraw: 2\nquestions:\n  - { key: a, text: T, correct: [A], wrong: [B], explanation: E }',
      /draw exceeds/,
    ],
    [
      'a repeated option',
      'fr/quizzes/x.yaml',
      'subject: mathematiques\ntitle: T\nfeedback: IMMEDIATE\ndraw: 1\nquestions:\n  - { key: a, text: T, correct: [A], wrong: [A], explanation: E }',
      /duplicate option/,
    ],
    [
      'an English version with other sections',
      'en/lessons/le-cycle-airac.md',
      '---\ntitle: T\n---\n' +
        valid()
          .replace(/^---[\s\S]*?---\n/, '')
          .replace('[EXAMPLE]', '[EXAMPLE verify]'),
      /English sections do not match/,
    ],
    [
      'an English version of nothing',
      'en/lessons/x.md',
      '---\ntitle: T\n---\n' + valid().replace(/^---[\s\S]*?---\n/, ''),
      /unknown lesson/,
    ],
    [
      'an English question with a missing answer',
      'fr/quizzes/x.yaml',
      'subject: mathematiques\ntitle: T\nfeedback: IMMEDIATE\ndraw: 1\nquestions:\n  - { key: a, text: T, correct: [A], wrong: [B, C], explanation: E, en: { text: T, correct: [A], wrong: [B], explanation: E } }',
      /do not match the French/,
    ],
    [
      'a register without a document that lessons use',
      'documents.yaml',
      '- { key: autre, title: T, source: S, scope: ICAO, part: ICAO }',
      /unknown document/,
    ],
    [
      'a verification date without the revision',
      'documents.yaml',
      "- { key: a, title: T, source: S, scope: ICAO, part: ICAO, verifiedOn: '2026-12-24' }",
      /needs the revision/,
    ],
    [
      'redistribution without a written permission',
      'documents.yaml',
      '- { key: a, title: T, source: S, scope: NATIONAL, part: GEN, permission: REDISTRIBUTE, url: "https://example.org" }',
      /permissionReference/,
    ],
    [
      'an effective date outside the AIRAC calendar',
      'documents.yaml',
      "- { key: a, title: T, source: S, scope: NATIONAL, part: AMDT, effectiveOn: '2027-01-22' }",
      /not an AIRAC date/,
    ],
    [
      'a comparison without saying how the material was obtained',
      'reviews.yaml',
      "- { lesson: le-cycle-airac, on: '2026-12-24', by: X, kind: COMPARISON, comment: C, comparedWith: Cours }",
      /authorization/,
    ],
    [
      'a review of an unknown lesson',
      'reviews.yaml',
      "- { lesson: x, on: '2026-12-24', by: X, kind: SUGGESTION, comment: C }",
      /unknown lesson/,
    ],
  ])('refuses %s', (_, file, text, message) => {
    const target = join(dir, file.replaceAll('/', '-'));
    cpSync(DEFAULT_CONTENT_DIR, target, { recursive: true });
    writeFileSync(join(target, file), text);
    expect(() => loadContent(target)).toThrow(message);
  });

  it('refuses a signature while a reported error is open, and accepts it once resolved', () => {
    const target = join(dir, 'signature');
    cpSync(DEFAULT_CONTENT_DIR, target, { recursive: true });
    const lesson = join(target, 'fr/lessons/le-cycle-airac.md');
    writeFileSync(
      lesson,
      readFileSync(lesson, 'utf8').replace(/^---\n/, "---\nreview: { by: X, on: '2026-12-24' }\n"),
    );
    const report = (end: string) =>
      writeFileSync(
        join(target, 'reviews.yaml'),
        `- { lesson: le-cycle-airac, on: '2026-12-24', by: X, kind: ERROR, comment: C${end} }`,
      );
    report('');
    expect(() => loadContent(target)).toThrow(/still open/);
    report(", resolvedOn: '2026-12-25', resolution: Corrigé");
    expect(loadContent(target).reviews).toHaveLength(1);
  });
});
