import type { HealthResponse } from '@atc/shared';
import { Router } from 'express';
import type { Database } from '../../database/client.js';
import { AppError } from '../../utils/app-error.js';

const ok: HealthResponse = { status: 'ok' };

export function healthRoutes(db: Pick<Database, '$queryRaw'>): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json(ok);
  });

  router.get('/ready', async (req, res) => {
    try {
      await db.$queryRaw`SELECT 1`;
    } catch (error) {
      req.log.error({ err: error }, 'Readiness check failed');
      throw new AppError(503, 'SERVICE_UNAVAILABLE', 'The service is not ready.');
    }
    res.json(ok);
  });

  return router;
}
