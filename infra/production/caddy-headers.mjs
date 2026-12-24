// Turns the shared security headers into Caddy syntax, so that production serves exactly what
// the browser tests ran under.
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { URL } from 'node:url';

const file = new URL('../security-headers.json', import.meta.url);
const headers = JSON.parse(readFileSync(file, 'utf8'));
const lines = Object.entries(headers).map(([name, value]) => `\t${name} "${value}"`);
process.stdout.write(`header {\n${lines.join('\n')}\n\t-Server\n}\n`);
