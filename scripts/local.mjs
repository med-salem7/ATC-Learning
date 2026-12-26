// Installs and starts the platform on one computer: `npm run local`.
// Needs Node.js and a running Docker. Safe to repeat: settings and data are kept.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const envFile = join(root, 'apps/backend/.env');
const windows = process.platform === 'win32';

function stop(message) {
  console.error(`\n${message}`);
  process.exit(1);
}

function run(title, command, args, hint) {
  console.log(`\n> ${title}`);
  // npm is a .cmd file on Windows, which only a shell can start. All arguments are fixed text.
  const shell = windows && command === 'npm';
  const { status } = spawnSync(command, args, { cwd: root, stdio: 'inherit', shell });
  if (status !== 0) stop(`Failed: ${title}.${hint ? ` ${hint}` : ''}`);
}

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 22)) {
  stop(
    `Node.js 22.22 or later is needed; this is ${process.versions.node}. See https://nodejs.org`,
  );
}
if (spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) {
  stop(
    'Docker is not running. Install and open Docker Desktop, wait until it is ready, then repeat.',
  );
}

if (!existsSync(envFile)) {
  const password = () => randomBytes(24).toString('hex');
  const key = () => randomBytes(32).toString('base64');
  const [admin, app, migrator] = [password(), password(), password()];
  // Forward slashes also work on Windows, where "\n" in a path would be read as a line break.
  const uploads = join(homedir(), '.atc-learning', 'uploads').replaceAll('\\', '/');
  mkdirSync(uploads, { recursive: true });
  const database = '127.0.0.1:55433/atc_learning';
  writeFileSync(
    envFile,
    `# Written by \`npm run local\`. For this computer only; never share or commit.
NODE_ENV=development
HOST=127.0.0.1
PORT=4000
LOG_LEVEL=info
APP_ORIGIN=http://localhost:5173
TRUST_PROXY_HOPS=0
POSTGRES_PASSWORD=${admin}
ATC_APP_PASSWORD=${app}
ATC_MIGRATOR_PASSWORD=${migrator}
DATABASE_URL=postgresql://atc_app:${app}@${database}
MIGRATION_DATABASE_URL=postgresql://atc_migrator:${migrator}@${database}
TOTP_ENCRYPTION_KEYS=k1:${key()}
HMAC_KEY=${key()}
SMTP_URL=smtp://127.0.0.1:1025
MAIL_FROM="ATC-Learning <no-reply@example.org>"
UPLOAD_DIR="${uploads}"
`,
    { mode: 0o600 },
  );
  console.log('Settings written to apps/backend/.env');
} else if (!readFileSync(envFile, 'utf8').includes('POSTGRES_PASSWORD=')) {
  stop('apps/backend/.env was made by hand. Use the manual steps in README.md, or move it away.');
}

const lock = join(root, 'package-lock.json');
const installed = join(root, 'node_modules/.package-lock.json');
if (!existsSync(installed) || statSync(installed).mtimeMs < statSync(lock).mtimeMs) {
  run('Installing dependencies', 'npm', ['ci']);
}
const compose = [
  'compose',
  '--env-file',
  envFile,
  '-f',
  join(root, 'infra/docker-compose.local.yml'),
];
run('Starting the database and the mailbox', 'docker', [...compose, 'up', '-d', '--wait']);
run(
  'Preparing the database',
  'npm',
  ['run', 'db:migrate'],
  'If apps/backend/.env was deleted, the old database still has the old passwords.',
);
run('Building', 'npm', ['run', 'build']);
run('Loading the lessons', 'npm', ['run', 'db:seed']);

console.log(`
Ready in a few seconds:
  Platform   http://localhost:5173
  Mailbox    http://localhost:8025   (sign-up emails arrive here)
Ctrl+C stops the platform.
`);
run('Starting', 'npm', ['run', 'dev']);
