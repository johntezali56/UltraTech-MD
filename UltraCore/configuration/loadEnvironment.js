import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

// Find the project root by looking upwards for env/.env, then from the working directory.
function findRoot() {
  for (const start of [here, process.cwd()]) {
    let dir = start;
    for (let i = 0; i < 5; i++) {
      if (fs.existsSync(path.join(dir, 'env', '.env'))) return dir;
      dir = path.dirname(dir);
    }
  }
  return path.resolve(here, '..', '..');
}

const root = findRoot();
export const environmentFile = path.join(root, 'env', '.env');
export const legacyEnvironmentFile = path.join(root, '.env');
export const exampleEnvironmentFile = path.join(root, 'env', '.env.example');

const isPlaceholder = (value) => !value || !String(value).trim() || /^(?:x{3,}|PASTE_|paste[_ -]|put your|your[_ -]|change[_ -]?me|placeholder)/i.test(String(value).trim());

function readEnvironment(filePath) {
  try {
    if (!fs.existsSync(filePath)) return {};
    return dotenv.parse(fs.readFileSync(filePath));
  } catch (error) {
    console.error('[ENV] could not read', filePath, error.message);
    return {};
  }
}

const currentValues = readEnvironment(environmentFile);
const legacyValues = readEnvironment(legacyEnvironmentFile);
const exampleValues = readEnvironment(exampleEnvironmentFile);
// The hosting platform assigns these, so its value must win.
const platformOwned = new Set(['PORT', 'NODE_ENV']);

// env/.env wins over stale panel/shell variables. The old root .env only fills gaps.
for (const key of new Set([...Object.keys(currentValues), ...Object.keys(legacyValues)])) {
  if (platformOwned.has(key) && process.env[key]) continue;
  const value = currentValues[key];
  if (!isPlaceholder(value) && value !== exampleValues[key]) {
    process.env[key] = value.trim();
  } else if (isPlaceholder(process.env[key])) {
    const fallback = !isPlaceholder(legacyValues[key]) ? legacyValues[key] : value;
    if (fallback !== undefined) process.env[key] = fallback;
  }
}

console.info(`[ENV] ${Object.keys(currentValues).length ? 'loaded' : 'NOT FOUND or empty:'} ${environmentFile}`);

export const environmentLoadResult = Object.freeze({
  loaded: Object.keys(currentValues).length > 0 || Object.keys(legacyValues).length > 0,
  usedLegacyEnvironment: fs.existsSync(legacyEnvironmentFile) && Object.keys(legacyValues).length > 0,
  path: environmentFile
});
