import type { Logger } from 'pino';

export interface BackgroundTasks {
  /** Runs work after the response, so its duration reveals nothing to the client. */
  run(name: string, task: () => Promise<unknown>): void;
  idle(): Promise<void>;
}

export function createBackgroundTasks(logger: Logger): BackgroundTasks {
  const pending = new Set<Promise<unknown>>();
  return {
    run(name, task) {
      const promise = task()
        .catch((error: unknown) =>
          logger.error({ err: error, task: name }, 'Background task failed'),
        )
        .finally(() => pending.delete(promise));
      pending.add(promise);
    },
    async idle() {
      while (pending.size > 0) await Promise.all(pending);
    },
  };
}
