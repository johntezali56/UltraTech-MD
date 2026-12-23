import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const environmentFile = path.resolve(here, '..', '..', 'env', '.env');
export const legacyEnvironmentFile = path.resolve(here, '..', '..', '.env');
export const exampleEnvironmentFile = path.resolve(here, '..', '..', 'env', '.env.example');

function readEnvironment(filePath) {
  try {
    if (!fs.existsSync(filePath)) return {};
    return dotenv.parse(fs.readFileSync(filePath));
  } catch {
    return {};
  }
}

const currentValues = readEnvironment(environmentFile);
const legacyValues = readEnvironment(legacyEnvironmentFile);
const exampleValues = readEnvironment(exampleEnvironmentFile);
const isPlaceholder = (value) => !value || /^(?:x{3,}|PASTE_|paste[_ -]|put your|your[_ -]|change[_ -]?me|placeholder)/i.test(String(value).trim());

// Platform-injected variables win. For upgrades from the old root .env layout,
// retain legacy user values whenever the new file still contains template defaults.
for (const key of new Set([...Object.keys(currentValues), ...Object.keys(legacyValues)])) {
  if (process.env[key] !== undefined && !isPlaceholder(process.env[key])) continue;
  let value = currentValues[key];
  const legacyValue = legacyValues[key];
  const templateValue = exampleValues[key];
  if (legacyValue !== undefined && (value === undefined || isPlaceholder(value) || value === templateValue)) {
    value = legacyValue;
  }
  if (value !== undefined) process.env[key] = value;
}

export const environmentLoadResult = Object.freeze({
  loaded: Object.keys(currentValues).length > 0 || Object.keys(legacyValues).length > 0,
  usedLegacyEnvironment: fs.existsSync(legacyEnvironmentFile) && Object.keys(legacyValues).length > 0,
  path: environmentFile
});
