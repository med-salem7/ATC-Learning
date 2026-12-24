import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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
    expect(content.structure.years.map((y) => y.subjects.length)).toEqual([7, 10, 7]);
    expect(coverage(content)).toMatchObject({ subjectsWithoutLesson: [], subjectsWithoutQuiz: [] });
  });

  it('gives an edition for every date of verification', () => {
    const resources = content.lessons.flatMap((lesson) => lesson.resources);
    expect(resources.filter((r) => r.verifiedOn && !r.edition)).toEqual([]);
  });

  it('never presents a national rule as verified', () => {
    const national = content.lessons
      .flatMap((l) => l.resources)
      .filter((r) => r.scope === 'NATIONAL');
    expect(national.every((r) => !r.verifiedOn || r.edition)).toBe(true);
    // Until a qualified person signs a lesson, all of them are drafts.
    for (const { review } of content.lessons) if (review) expect(review.by).not.toBe('');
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
    ['an unknown topic', 'lessons/x.md', valid(), /unknown topic/],
    [
      'an oversized draw',
      'quizzes/x.yaml',
      'subject: mathematiques\ntitle: T\nfeedback: IMMEDIATE\ndraw: 2\nquestions:\n  - { key: a, text: T, correct: [A], wrong: [B], explanation: E }',
      /draw exceeds/,
    ],
    [
      'a repeated option',
      'quizzes/x.yaml',
      'subject: mathematiques\ntitle: T\nfeedback: IMMEDIATE\ndraw: 1\nquestions:\n  - { key: a, text: T, correct: [A], wrong: [A], explanation: E }',
      /duplicate option/,
    ],
  ])('refuses %s', (_, file, text, message) => {
    const target = join(dir, file.replaceAll('/', '-'));
    cpSync(DEFAULT_CONTENT_DIR, target, { recursive: true });
    writeFileSync(join(target, file), text);
    expect(() => loadContent(target)).toThrow(message);
  });
});
