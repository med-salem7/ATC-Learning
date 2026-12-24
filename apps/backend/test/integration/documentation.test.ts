import {
  type AttemptResponse,
  documentsResponseSchema,
  lessonResponseSchema,
  progressResponseSchema,
  yearsResponseSchema,
} from '@atc/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { addTranslation, type Content } from '../../src/content/load.js';
import { documentsFileSchema } from '../../src/content/schema.js';
import { seedContent } from '../../src/content/seed.js';
import { createDatabase } from '../../src/database/client.js';
import { fixtureContent } from '../fixtures.js';
import { type Client, createHarness } from '../harness.js';
import { testDatabaseUrl } from '../test-env.js';

const h = createHarness();
const migrator = createDatabase(testDatabaseUrl('TEST_MIGRATION_DATABASE_URL'));

const ENGLISH = `---
title: Lesson one
---
## [OBJECTIVES] Objectives
Text.
## [INTRODUCTION] Introduction
Text.
## [EXPLANATION verify] English rule
English body.
## [TERMINOLOGY] Words
Text.
## [EXAMPLE 3d=tower] Example
Text.
## [SUMMARY] Summary
Text.
## [REVISION_QUESTIONS] Questions
Text.
`;

/** The fixture, with a documentation module, a register and English texts. */
function withDocumentation(): Content {
  const content = fixtureContent();
  content.structure.years.push({
    number: 0,
    title: 'Documentation',
    subjects: [
      {
        slug: 'module',
        title: 'Module',
        topics: [{ slug: 'sujet-module', title: 'Sujet', proposed: false }],
      },
    ],
  });
  content.documents = documentsFileSchema.parse([
    {
      key: 'inconnu',
      title: 'AIP',
      source: 'Éditeur',
      scope: 'NATIONAL',
      part: 'GEN',
      followsAirac: true,
      url: 'https://example.org/prive',
    },
    {
      key: 'lu',
      title: 'Annexe',
      source: 'OACI',
      scope: 'ICAO',
      part: 'ICAO',
      revision: 'Édition 1',
      verifiedOn: '2026-01-02',
      url: 'https://example.org/annexe',
      permission: 'LINK',
    },
  ]);
  const [first] = content.lessons;
  addTranslation(first!, ENGLISH);
  first!.resources = [
    { document: 'inconnu', kind: 'REFERENCE' },
    { document: 'lu', detail: '§ 6.2', kind: 'REFERENCE' },
  ];
  content.lessons.push({
    ...content.lessons[2]!,
    slug: 'lecon-module',
    title: 'Leçon du module',
    topic: 'sujet-module',
  });
  for (const quiz of content.quizzes) {
    for (const question of quiz.questions) {
      question.en = {
        text: `English ${question.key}`,
        correct: question.correct.map((_, i) => `Right ${question.key} ${i}`),
        wrong: question.wrong.map((_, i) => `False ${question.key} ${i}`),
        explanation: `SECRET-EXPLICATION EN ${question.key}`,
      };
    }
  }
  return content;
}

let client: Client;
beforeAll(async () => {
  await h.reset();
  await seedContent(migrator, withDocumentation());
});
beforeEach(async () => {
  await h.reset();
  ({ client } = await h.enrol('amira@example.tn'));
});
afterAll(async () => {
  // The next files expect the plain fixture, without anything left from this one.
  await seedContent(migrator, fixtureContent());
  await migrator.$disconnect();
  await h.close();
});

describe('documentation module', () => {
  it('stays outside the three years and their totals', async () => {
    const { years } = yearsResponseSchema.parse((await client.get('/years')).body);
    expect(years.map((y) => [y.number, y.totalLessons])).toEqual([
      [1, 3],
      [2, 0],
    ]);
    await client.send('put', '/lessons/lecon-module/progress', {
      sectionPosition: 2,
      percentRead: 20,
    });
    await client.send('put', '/lessons/lecon-module/completion');
    const progress = progressResponseSchema.parse((await client.get('/progress')).body);
    expect(progress.overall).toMatchObject({ completedLessons: 0, totalLessons: 3 });
    expect(progress.recentLessons).toMatchObject([{ slug: 'lecon-module', yearNumber: 0 }]);
    expect((await client.get('/years/0/subjects')).body).toMatchObject({
      subjects: [{ slug: 'module', completedLessons: 1, totalLessons: 1 }],
    });
  });

  it('keeps the register for fully authenticated students', async () => {
    expect((await h.client().get('/documents')).status).toBe(401);
    expect((await client.get('/documents')).status).toBe(200);
  });

  it('gives source, dates and status, and no address without permission', async () => {
    const response = await client.get('/documents');
    const { documents } = documentsResponseSchema.parse(response.body);
    expect(documents).toMatchObject([
      { key: 'inconnu', status: 'UNVERIFIED', verifiedOn: null, url: null, permission: 'UNKNOWN' },
      { key: 'lu', status: 'VERIFIED', verifiedOn: '2026-01-02', revision: 'Édition 1' },
    ]);
    expect(response.text).not.toContain('example.org/prive');
    const { text } = await client.get('/lessons/lecon-un');
    expect(text).not.toContain('example.org/prive');
  });

  it('returns both languages of a lesson, and says when English is missing', async () => {
    const both = lessonResponseSchema.parse((await client.get('/lessons/lecon-un')).body);
    expect(both.titleEn).toBe('Lesson one');
    expect(both.sections[2]!.english).toEqual({
      title: 'English rule',
      bodyMarkdown: 'English body.',
    });
    expect(both.resources.map((r) => r.document?.key)).toEqual(['inconnu', 'lu']);
    const french = lessonResponseSchema.parse((await client.get('/lessons/lecon-deux')).body);
    expect(french.titleEn).toBeNull();
    expect(french.sections.every((s) => s.english === null)).toBe(true);
  });

  it('never reveals an answer through the English texts', async () => {
    const response = await client.post('/quiz-attempts', { quizSlug: 'quiz-final' });
    expect(response.text).not.toMatch(/correct|explanation|SECRET-EXPLICATION/i);
    const attempt = response.body as AttemptResponse;
    for (const question of attempt.questions) {
      expect(question.textEn).toMatch(/^English q/);
      // Each French option keeps its own translation, whatever the drawn order.
      for (const { text, textEn } of question.options) {
        expect(textEn).toMatch(text.startsWith('Juste') ? /^Right/ : /^False/);
      }
    }
    const done = await client.post(`/quiz-attempts/${attempt.id}/submit`);
    expect((done.body as AttemptResponse).questions[0]!.correction?.explanationEn).toMatch(
      /^SECRET-EXPLICATION EN/,
    );
  });

  it('lets only the content role write the register', async () => {
    for (const sql of [
      `UPDATE reference_documents SET permission = 'REDISTRIBUTE'`,
      'DELETE FROM reference_documents',
    ]) {
      await expect(h.db.$executeRawUnsafe(sql)).rejects.toThrow(/permission denied/);
    }
    // The database itself refuses a verification date without a revision.
    await expect(
      migrator.$executeRawUnsafe(
        `UPDATE reference_documents SET verified_on = now() WHERE key = 'inconnu'`,
      ),
    ).rejects.toThrow(/check constraint/);
  });
});
