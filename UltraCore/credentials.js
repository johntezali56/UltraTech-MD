import { runtimeEnv } from './configuration/settings.js';

const groqKeys = [
  runtimeEnv.GROQ_API_KEY,
  runtimeEnv.GROQ_KEY,
  runtimeEnv.GROQ_KEY_1,
  runtimeEnv.GROQ_KEY_2,
  runtimeEnv.GROQ_KEY_3,
  ...(runtimeEnv.GROQ_KEYS || '').split(',')
].map((key) => String(key || '').trim()).filter(Boolean);

export const GROQ_API_KEYS = [...new Set(groqKeys)];
export const GROQ_API_KEY = GROQ_API_KEYS[0] || '';
export const GITHUB_TOKEN = runtimeEnv.GITHUB_TOKEN || runtimeEnv.GH_TOKEN || '';
export const ULTRATECH_API_FALLBACK = '';
export const ULTRATECH_API_KEY = runtimeEnv.ULTRATECH_API_KEY || '';
