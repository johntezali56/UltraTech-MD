import fs from 'node:fs';
import path from 'node:path';

const PRESERVED_NAMES = new Set([
  '.env', 'config.env', 'keys.js', 'session.json', 'creds.json',
  'store.json', 'toxicai_memory.json'
]);
const PRESERVED_DIRS = new Set([
  '.git', 'node_modules', 'session', 'sessions', 'session-data',
  'tmp', '.tmp', 'temp', 'temporary', 'logs', 'log',
  'cache', 'caches', '.cache', 'runtime'
]);
const PRESERVED_EXTENSIONS = new Set([
  '.log', '.session', '.db', '.sqlite', '.sqlite3', '.wal', '.shm'
]);

export function isRuntimePath(relativePath) {
  const normalized = String(relativePath || '').replace(/\\/g, '/').replace(/^\.\//, '');
  if (!normalized || normalized === '.') return false;
  const parts = normalized.split('/').filter(Boolean);
  const lower = parts.map(part => part.toLowerCase());

  if (lower.some(part => PRESERVED_NAMES.has(part))) return true;
  if (lower.some(part => PRESERVED_DIRS.has(part))) return true;
  if (lower.some(part => part.includes('annie') && part.includes('temp'))) return true;
  if (lower.some(part => part === 'session' || part === 'sessions')) return true;

  const base = lower[lower.length - 1] || '';
  const extension = path.posix.extname(base);
  if (PRESERVED_EXTENSIONS.has(extension)) return true;
  if (lower.includes('database') && ['.json', '.db', '.sqlite', '.sqlite3'].includes(extension)) return true;
  if (lower.includes('data') && ['.db', '.sqlite', '.sqlite3', '.wal', '.shm'].includes(extension)) return true;
  return false;
}

/**
 * Copy a downloaded repository tree without replacing local credentials,
 * WhatsApp sessions, Annie's temporary data, logs, caches, or runtime stores.
 * Existing files absent from the new release are deliberately not deleted.
 */
export function copyUpdateTree(sourceRoot, targetRoot) {
  const source = path.resolve(sourceRoot);
  const target = path.resolve(targetRoot);
  if (!fs.existsSync(source) || !fs.statSync(source).isDirectory()) {
    throw new Error('Downloaded update folder is missing.');
  }
  if (source === target || target.startsWith(source + path.sep)) {
    throw new Error('Unsafe update source/target paths.');
  }

  let copied = 0;
  let preserved = 0;
  const walk = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const from = path.join(directory, entry.name);
      const rel = path.relative(source, from).split(path.sep).join('/');
      if (isRuntimePath(rel)) {
        preserved++;
        continue;
      }
      const to = path.join(target, ...rel.split('/'));
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        fs.mkdirSync(to, { recursive: true });
        walk(from);
      } else if (entry.isFile()) {
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.copyFileSync(from, to);
        try { fs.chmodSync(to, fs.statSync(from).mode); } catch {}
        copied++;
      }
    }
  };
  walk(source);
  return { copied, preserved };
}
