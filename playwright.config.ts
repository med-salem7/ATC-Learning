import { defineConfig, devices } from '@playwright/test';

// Runs the production builds: `npm run build` first. The API reads apps/backend/.env.
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  use: { baseURL: 'http://localhost:4173', locale: 'fr-FR' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: 'node --env-file-if-exists=.env dist/server.js',
      cwd: 'apps/backend',
      url: 'http://127.0.0.1:4000/api/v1/health/ready',
    },
    { command: 'npm run preview', cwd: 'apps/frontend', url: 'http://localhost:4173' },
  ],
});
