import {
  type LessonListResponse,
  lessonSearchQuerySchema,
  slugSchema,
  updateProgressSchema,
  yearNumberSchema,
} from '@atc/shared';
import { Router } from 'express';
import { authOf } from '../../middleware/auth.js';
import { validate } from '../../utils/validate.js';
import type { CatalogueService } from './catalogue.service.js';

type SetArgs = [slug: string, userId: string, value: boolean];

export function catalogueRoutes(service: CatalogueService): Router {
  const router = Router();

  router.get('/years', async (req, res) => {
    res.json(await service.years(authOf(req, 'FULL').userId));
  });

  router.get('/years/:year/subjects', async (req, res) => {
    const year = validate(yearNumberSchema, req.params.year);
    res.json(await service.subjects(year, authOf(req, 'FULL').userId));
  });

  router.get('/subjects/:slug/lessons', async (req, res) => {
    const slug = validate(slugSchema, req.params.slug);
    const body: LessonListResponse = {
      lessons: await service.lessonsOf(slug, authOf(req, 'FULL').userId),
    };
    res.json(body);
  });

  router.get('/lessons', async (req, res) => {
    const query = validate(lessonSearchQuerySchema, req.query);
    res.json(await service.search(query, authOf(req, 'FULL').userId));
  });

  router.get('/lessons/:slug', async (req, res) => {
    const slug = validate(slugSchema, req.params.slug);
    res.json(await service.lesson(slug, authOf(req, 'FULL').userId));
  });

  router.put('/lessons/:slug/progress', async (req, res) => {
    const slug = validate(slugSchema, req.params.slug);
    const input = validate(updateProgressSchema, req.body);
    await service.saveProgress(slug, authOf(req, 'FULL').userId, input);
    res.status(204).end();
  });

  for (const [path, set] of [
    ['completion', (...args: SetArgs) => service.setCompleted(...args)],
    ['bookmark', (...args: SetArgs) => service.setBookmarked(...args)],
  ] as const) {
    router.put(`/lessons/:slug/${path}`, async (req, res) => {
      await set(validate(slugSchema, req.params.slug), authOf(req, 'FULL').userId, true);
      res.status(204).end();
    });
    router.delete(`/lessons/:slug/${path}`, async (req, res) => {
      await set(validate(slugSchema, req.params.slug), authOf(req, 'FULL').userId, false);
      res.status(204).end();
    });
  }

  router.get('/documents', async (req, res) => {
    authOf(req, 'FULL');
    res.json(await service.documents());
  });

  router.get('/bookmarks', async (req, res) => {
    const body: LessonListResponse = {
      lessons: await service.bookmarks(authOf(req, 'FULL').userId),
    };
    res.json(body);
  });

  return router;
}
