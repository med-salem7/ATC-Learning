import { defineConfig, devices } from '@playwright/test';

// Runs the production builds: `npm run build` first. The API uses its own database, given by
// E2E_DATABASE_URL and E2E_MIGRATION_DATABASE_URL in apps/backend/.env.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  use: { baseURL: 'http://localhost:4173', locale: 'fr-FR' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: 'node --env-file-if-exists=apps/backend/.env e2e/api-server.mjs',
      url: 'http://127.0.0.1:4010/api/v1/health/ready',
      gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    },
    {
      command: 'npm run preview',
      cwd: 'apps/frontend',
      env: { API_PROXY_TARGET: 'http://127.0.0.1:4010' },
      url: 'http://localhost:4173',
    },
  ],
});
