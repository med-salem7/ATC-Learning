import {
  type AttemptHistoryResponse,
  type AttemptQuestion,
  type AttemptResponse,
  attemptResponseSchema,
  quizzesResponseSchema,
} from '@atc/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createHarness, type Client } from '../harness.js';

const h = createHarness();
let client: Client;
beforeEach(async () => {
  await h.reset();
  ({ client } = await h.enrol('amira@example.tn'));
});
afterAll(() => h.close());

async function start(quizSlug: string): Promise<AttemptResponse> {
  return attemptResponseSchema.parse((await client.post('/quiz-attempts', { quizSlug })).body);
}
const answer = (attempt: AttemptResponse, question: AttemptQuestion, optionIds: string[]) =>
  client.send('put', `/quiz-attempts/${attempt.id}/answers/${question.id}`, { optionIds });
const submit = (attempt: AttemptResponse) => client.post(`/quiz-attempts/${attempt.id}/submit`);

/** The fixture's wording tells the test, not the student, which options are right. */
const right = (q: AttemptQuestion) =>
  q.options.filter((o) => o.text.startsWith('Juste')).map((o) => o.id);
const wrong = (q: AttemptQuestion) => [q.options.find((o) => o.text.startsWith('Faux'))!.id];

const LEAKS = /correct|explanation|SECRET-EXPLICATION|revision|contentKey|"score":\d/i;

describe('before submission', () => {
  it('reveals nothing about the answers', async () => {
    const attempt = await start('quiz-final');
    expect(attempt.questions).toHaveLength(3);
    const [first] = attempt.questions;
    for (const response of [
      await client.post('/quiz-attempts', { quizSlug: 'quiz-final' }),
      await answer(attempt, first!, right(first!)),
      await client.get(`/quiz-attempts/${attempt.id}`),
      await client.get('/quiz-attempts'),
      await client.get('/subjects/matiere-un/quizzes'),
      await client.get('/progress'),
      await client.get('/quizzes/quiz-final'),
    ]) {
      expect(response.text).not.toMatch(LEAKS);
    }
  });

  it('lets a final-feedback answer change, and grades the last one', async () => {
    const attempt = await start('quiz-final');
    const [first] = attempt.questions;
    await answer(attempt, first!, wrong(first!));
    expect((await answer(attempt, first!, right(first!))).status).toBe(200);
    expect((await submit(attempt)).body).toMatchObject({ score: 1, maxScore: 3 });
  });

  it('reveals only the answered question in immediate mode, then locks it', async () => {
    const attempt = await start('quiz-immediat');
    const [first, second] = attempt.questions;
    const response = await answer(attempt, first!, wrong(first!));
    expect((response.body as AttemptQuestion).correction).toMatchObject({
      isCorrect: false,
      correctOptionIds: expect.arrayContaining(right(first!)) as string[],
    });
    expect((await answer(attempt, first!, right(first!))).status).toBe(409);
    const { questions } = (await client.get(`/quiz-attempts/${attempt.id}`))
      .body as AttemptResponse;
    expect(questions.filter((q) => q.correction).map((q) => q.id)).toEqual([first!.id]);
    expect(questions.find((q) => q.id === second!.id)?.correction).toBeUndefined();
  });

  it('refuses options that do not fit the question', async () => {
    const attempt = await start('quiz-final');
    const single = attempt.questions.find((q) => q.kind === 'SINGLE')!;
    const other = attempt.questions.find((q) => q.id !== single.id)!;
    for (const ids of [
      [],
      single.options.map((o) => o.id),
      [other.options[0]!.id],
      [single.options[0]!.id, single.options[0]!.id],
      ['not-an-id'],
    ]) {
      expect((await answer(attempt, single, ids)).status).toBe(400);
    }
  });
});

describe('submission', () => {
  it('scores on the server, reveals every answer and refuses changes', async () => {
    const attempt = await start('quiz-final');
    for (const question of attempt.questions) await answer(attempt, question, right(question));
    const result = attemptResponseSchema.parse((await submit(attempt)).body);
    expect(result).toMatchObject({ status: 'SUBMITTED', score: 3, maxScore: 3 });
    expect(result.questions.every((q) => q.correction?.isCorrect)).toBe(true);
    const [first] = attempt.questions;
    expect((await answer(attempt, first!, wrong(first!))).status).toBe(409);
    expect((await submit(attempt)).status).toBe(409);
    const { quizzes } = quizzesResponseSchema.parse(
      (await client.get('/subjects/matiere-un/quizzes')).body,
    );
    expect(quizzes.map((q) => [q.slug, q.bestPercent])).toEqual([
      ['quiz-final', 100],
      ['quiz-immediat', null],
    ]);
  });

  it('gives no point for a partly correct multiple answer', async () => {
    // Three of four questions are drawn: start again until the multiple one is there.
    for (;;) {
      const attempt = await start('quiz-final');
      const multiple = attempt.questions.find((q) => q.kind === 'MULTIPLE');
      if (multiple) {
        await answer(attempt, multiple, right(multiple).slice(0, 1));
        expect((await submit(attempt)).body).toMatchObject({ score: 0 });
        return;
      }
      await submit(attempt);
    }
  });

  it('ignores a score sent by the client', async () => {
    const attempt = await start('quiz-final');
    const response = await client.post(`/quiz-attempts/${attempt.id}/submit`, { score: 3 });
    expect(response.body).toMatchObject({ score: 0 });
  });
});

describe('concurrency and history', () => {
  it('creates one attempt for simultaneous starts', async () => {
    const attempts = await Promise.all(Array.from({ length: 5 }, () => start('quiz-final')));
    expect(new Set(attempts.map((a) => a.id)).size).toBe(1);
    expect(await h.db.quizAttempt.count()).toBe(1);
  });

  it('accepts one of several simultaneous immediate answers and submissions', async () => {
    const attempt = await start('quiz-immediat');
    const [first] = attempt.questions;
    const answers = await Promise.all(
      first!.options.map((option) => answer(attempt, first!, [option.id])),
    );
    expect(answers.filter((r) => r.status === 200).length).toBeLessThanOrEqual(1);
    expect(answers.every((r) => [200, 400, 409].includes(r.status))).toBe(true);
    const submissions = await Promise.all([submit(attempt), submit(attempt), submit(attempt)]);
    expect(submissions.map((r) => r.status).sort()).toEqual([200, 409, 409]);
  });

  it('pages through past attempts, newest first', async () => {
    const ids: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      const attempt = await start('quiz-final');
      await submit(attempt);
      ids.unshift(attempt.id);
    }
    const page = async (query: string) =>
      (await client.get(`/quiz-attempts?${query}`)).body as AttemptHistoryResponse;
    const first = await page('limit=2');
    expect(first.attempts.map((a) => a.id)).toEqual(ids.slice(0, 2));
    const second = await page(`limit=2&cursor=${first.nextCursor}`);
    expect(second).toMatchObject({ attempts: [{ id: ids[2] }], nextCursor: null });
    expect((await page('quizSlug=quiz-immediat')).attempts).toEqual([]);
  });

  it('answers unknown quizzes and attempts with 404', async () => {
    expect((await client.post('/quiz-attempts', { quizSlug: 'inconnu' })).status).toBe(404);
    const id = '00000000-0000-4000-8000-000000000000';
    expect((await client.get(`/quiz-attempts/${id}`)).status).toBe(404);
    expect((await client.get('/quiz-attempts/1')).status).toBe(400);
  });
});
