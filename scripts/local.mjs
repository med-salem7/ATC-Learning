// Installs and starts the platform on one computer: `npm run local`.
// Needs Node.js and a running Docker. Safe to repeat: settings and data are kept.
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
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

/** Also false for ports that Windows reserves for itself, although nothing uses them. */
function available(port) {
  return new Promise((resolve) => {
    const server = createServer();
    server.once('error', () => resolve(false));
    server.listen({ port, host: '127.0.0.1', exclusive: true }, () =>
      server.close(() => resolve(true)),
    );
  });
}

async function firstAvailable(ports) {
  for (const port of ports) if (await available(port)) return port;
  return stop(`None of these ports can be used on this computer: ${ports.join(', ')}.`);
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
  // The ports are chosen below, at every start.
  const database = '127.0.0.1:0/atc_learning';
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
SMTP_URL=smtp://127.0.0.1:0
MAIL_FROM="Tunatis <no-reply@example.org>"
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

const composeFile = join(root, 'infra/docker-compose.local.yml');
for (const port of [5173, 4000]) {
  if (!(await available(port))) {
    stop(
      `Port ${port} is in use or reserved. Close the other program (perhaps an earlier start of this one), or restart the computer, then repeat.`,
    );
  }
}
// Frees the ports of an earlier run. The data stays in its volume.
spawnSync('docker', ['compose', '-p', 'atc-learning-local', 'down'], { stdio: 'ignore' });
const ports = {
  LOCAL_DB_PORT: await firstAvailable([15433, 25433, 35433, 5433, 5432, 45433]),
  LOCAL_SMTP_PORT: await firstAvailable([1025, 11025, 21025, 31025]),
  LOCAL_MAILBOX_PORT: await firstAvailable([8025, 18025, 28025, 38025]),
};
const settings = readFileSync(envFile, 'utf8')
  .split(/\r?\n/)
  .filter((line) => line && !line.startsWith('LOCAL_'))
  .map((line) =>
    line
      .replace(/^((?:MIGRATION_)?DATABASE_URL=.*@127\.0\.0\.1:)\d+/, `$1${ports.LOCAL_DB_PORT}`)
      // The name of the platform before December 2026.
      .replace(/^(MAIL_FROM=")ATC-Learning /, '$1Tunatis ')
      .replace(/^(SMTP_URL=smtp:\/\/127\.0\.0\.1:)\d+/, `$1${ports.LOCAL_SMTP_PORT}`),
  );
for (const [name, port] of Object.entries(ports)) settings.push(`${name}=${port}`);
writeFileSync(envFile, `${settings.join('\n')}\n`);

const compose = ['compose', '--env-file', envFile, '-f', composeFile];
run('Starting the database and the mailbox', 'docker', [...compose, 'up', '-d', '--wait']);
run(
  'Preparing the database',
  'npm',
  ['run', 'db:migrate'],
  'If apps/backend/.env was deleted, the old database still has the old passwords.',
);
run('Building', 'npm', ['run', 'build']);
run('Loading the lessons', 'npm', ['run', 'db:seed']);

/** Starts one part of the platform, without a shell, and stops everything if it ends. */
const parts = [];
let stopping = false;
function stopAll(message) {
  if (stopping) return;
  stopping = true;
  for (const part of parts) part.kill();
  if (message) console.error(`\n${message}`);
  process.exitCode = message ? 1 : 0;
}
function start(name, folder, args) {
  const part = spawn(process.execPath, args, {
    cwd: join(root, folder),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  parts.push(part);
  let recent = '';
  for (const stream of [part.stdout, part.stderr]) {
    stream.on('data', (data) => {
      recent = `${recent}${data}`.slice(-4000);
      // Routine requests are not shown; warnings and errors are.
      for (const line of String(data).split('\n')) {
        if (line.trim() && !line.startsWith('{"level":30')) console.log(`[${name}] ${line}`);
      }
    });
  }
  part.on('error', (error) => stopAll(`Failed: ${name} could not start. ${error.message}`));
  part.on('exit', (code) => {
    stopAll(`Failed: ${name} stopped (code ${code}). Its last messages:\n${recent || '(none)'}`);
  });
  return () => recent;
}
async function answers(name, url, recent) {
  for (let second = 0; second < 90 && !stopping; second++) {
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(5000) })).ok) return true;
    } catch {
      // Not ready yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  stopAll(`Failed: ${name} does not answer. Its last messages:\n${recent() || '(none)'}`);
  return false;
}
process.on('SIGINT', () => stopAll());
process.on('SIGTERM', () => stopAll());

console.log(`\n> Starting (Node.js ${process.versions.node}, ${process.platform})`);
const api = start('api', 'apps/backend', ['--env-file=.env', 'dist/server.js']);
// This address also checks the connection to the database.
if (await answers('api', 'http://127.0.0.1:4000/api/v1/health/ready', api)) {
  const vite = join(root, 'node_modules/vite/bin/vite.js');
  const web = start('web', 'apps/frontend', [vite, 'preview', '--port', '5173', '--strictPort']);
  if (await answers('web', 'http://localhost:5173/', web)) {
    console.log(`
The platform is ready:
  Platform   http://localhost:5173
  Mailbox    http://localhost:${ports.LOCAL_MAILBOX_PORT}   (sign-up emails arrive here)
Keep this window open. Ctrl+C stops the platform.
`);
  }
}
