import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findAvailablePort } from './find-port.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const nextBin = path.join(rootDir, 'node_modules', 'next', 'dist', 'bin', 'next');

const requested = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const port = await findAvailablePort(Number.isFinite(requested) && requested > 0 ? requested : 3000, host);

if (port !== requested) {
  console.log(`[stage99] Port ${requested} is busy — automatically using http://${host}:${port}`);
} else {
  console.log(`[stage99] Starting production server at http://${host}:${port}`);
}

const child = spawn(process.execPath, [nextBin, 'start', '-H', host, '-p', String(port)], {
  cwd: rootDir,
  stdio: 'inherit',
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
