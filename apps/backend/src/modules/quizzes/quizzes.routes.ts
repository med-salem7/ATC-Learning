import {
  answerSchema,
  attemptHistoryQuerySchema,
  slugSchema,
  startAttemptSchema,
} from '@atc/shared';
import { Router } from 'express';
import { z } from 'zod';
import { authOf } from '../../middleware/auth.js';
import { validate } from '../../utils/validate.js';
import type { QuizService } from './quizzes.service.js';

const idSchema = z.uuid();

export function quizRoutes(service: QuizService): Router {
  const router = Router();

  router.get('/subjects/:slug/quizzes', async (req, res) => {
    const slug = validate(slugSchema, req.params.slug);
    res.json(await service.quizzesOf(slug, authOf(req, 'FULL').userId));
  });

  router.post('/quiz-attempts', async (req, res) => {
    const { quizSlug } = validate(startAttemptSchema, req.body);
    const { created, attempt } = await service.start(quizSlug, authOf(req, 'FULL').userId);
    res.status(created ? 201 : 200).json(attempt);
  });

  router.get('/quiz-attempts', async (req, res) => {
    const query = validate(attemptHistoryQuerySchema, req.query);
    res.json(await service.history(query, authOf(req, 'FULL').userId));
  });

  router.get('/quiz-attempts/:id', async (req, res) => {
    const id = validate(idSchema, req.params.id);
    res.json(await service.attempt(id, authOf(req, 'FULL').userId));
  });

  router.put('/quiz-attempts/:id/answers/:questionId', async (req, res) => {
    const id = validate(idSchema, req.params.id);
    const questionId = validate(idSchema, req.params.questionId);
    const { optionIds } = validate(answerSchema, req.body);
    res.json(await service.answer(id, questionId, optionIds, authOf(req, 'FULL').userId));
  });

  router.post('/quiz-attempts/:id/submit', async (req, res) => {
    const id = validate(idSchema, req.params.id);
    res.json(await service.submit(id, authOf(req, 'FULL').userId));
  });

  return router;
}
