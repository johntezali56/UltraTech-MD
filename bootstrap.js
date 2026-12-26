#!/usr/bin/env node
import { spawn } from 'node:child_process';
import './UltraCore/configuration/loadEnvironment.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const childScript = path.join(__dirname, 'UltraCore', 'engine.js');
const sessionDir = path.join(__dirname, 'Session');
fs.mkdirSync(sessionDir, { recursive: true });
const supervisorLockPath = path.join(sessionDir, '.supervisor.lock');
try {
  fs.writeFileSync(supervisorLockPath, String(process.pid), { flag: 'wx', mode: 0o600 });
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  let pid = 0;
  try { pid = Number.parseInt(fs.readFileSync(supervisorLockPath, 'utf8').trim(), 10); } catch {}
  let running = false;
  if (pid > 0 && pid !== process.pid) {
    try { process.kill(pid, 0); running = true; } catch (e) { running = e.code === 'EPERM'; }
  }
  if (running) {
    console.error('[UltraTech-MD] Supervisor is already running.');
    process.exit(1);
  }
  try { fs.unlinkSync(supervisorLockPath); } catch {}
  fs.writeFileSync(supervisorLockPath, String(process.pid), { flag: 'wx', mode: 0o600 });
}
const releaseSupervisorLock = () => {
  try {
    if (fs.readFileSync(supervisorLockPath, 'utf8').trim() === String(process.pid)) fs.unlinkSync(supervisorLockPath);
  } catch {}
};
process.once('exit', releaseSupervisorLock);
const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 30000;
const STABLE_UPTIME_MS = 60000;

let child = null;
let stopping = false;
let restartTimer = null;
let restartCount = 0;
let childStartedAt = 0;

function startChild() {
  if (stopping || child) return;
  childStartedAt = Date.now();
  console.log('[UltraTech-MD] Starting engine.js...');
  child = spawn(process.execPath, [childScript], {
    cwd: __dirname,
    env: process.env,
    stdio: 'inherit',
    windowsHide: true
  });

  child.once('error', (error) => {
    console.error('[UltraTech-MD] Could not start engine.js:', error.message);
  });

  child.once('exit', (code, signal) => {
    const uptime = Date.now() - childStartedAt;
    child = null;
    if (stopping) {
      process.exitCode = 0;
      return;
    }
    if (uptime >= STABLE_UPTIME_MS) restartCount = 0;
    const delay = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * (2 ** Math.min(restartCount, 10)));
    restartCount += 1;
    console.error(`[UltraTech-MD] engine.js exited (code=${code}, signal=${signal || 'none'}). Restarting in ${delay}ms.`);
    restartTimer = setTimeout(() => {
      restartTimer = null;
      startChild();
    }, delay);
  });
}

function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  console.log(`[UltraTech-MD] ${signal} received; stopping child process...`);
  if (restartTimer) {
    clearTimeout(restartTimer);
    restartTimer = null;
  }
  if (!child) {
    process.exit(0);
    return;
  }
  const activeChild = child;
  const forceTimer = setTimeout(() => {
    if (child === activeChild) {
      try { activeChild.kill('SIGKILL'); } catch {}
    }
  }, 10000);
  forceTimer.unref();
  try { activeChild.kill(signal); } catch {}
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
process.on('uncaughtException', (error) => {
  console.error('[UltraTech-MD] Supervisor error:', error);
  shutdown('SIGTERM');
});
process.on('unhandledRejection', (error) => {
  console.error('[UltraTech-MD] Supervisor rejection:', error);
});

startChild();
