import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let restartCount = 0;

function start() {
  const child = spawn(process.execPath, [path.join(projectRoot, 'bootstrap.js')], {
    cwd: projectRoot,
    stdio: 'inherit',
    env: process.env
  });
  child.once('close', () => {
    restartCount += 1;
    setTimeout(start, Math.min(restartCount * 2000, 15000));
  });
  child.once('error', (error) => console.error('[UltraTech-MD] Heartbeat launch failed:', error.message));
}

start();
