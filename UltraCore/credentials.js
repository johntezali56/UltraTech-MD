import { runtimeEnv } from './configuration/settings.js';

const clean = (value) => String(value || '').trim().replace(/^["']|["']$/g, '');
const groqKeys = [
  runtimeEnv.GROQ_API_KEY,
  runtimeEnv.GROQ_KEY,
  runtimeEnv.GROQ_KEY_1,
  runtimeEnv.GROQ_KEY_2,
  runtimeEnv.GROQ_KEY_3,
  ...(runtimeEnv.GROQ_KEYS || '').split(',')
].map(clean).filter(Boolean);

export const GROQ_API_KEYS = [...new Set(groqKeys)];
export const GROQ_API_KEY = GROQ_API_KEYS[0] || '';
export const OPENROUTER_API_KEY = clean(runtimeEnv.OPENROUTER_API_KEY);
export const GEMINI_API_KEY = clean(runtimeEnv.GEMINI_API_KEY);
export const SERPER_API_KEY = clean(runtimeEnv.SERPER_API_KEY);
export const TAVILY_API_KEY = clean(runtimeEnv.TAVILY_API_KEY);
export const OPENROUTER_MODEL = clean(runtimeEnv.OPENROUTER_MODEL) || 'openai/gpt-oss-120b';
export const GEMINI_MODEL = clean(runtimeEnv.GEMINI_MODEL) || 'gemini-2.5-flash';
export const GITHUB_TOKEN = clean(runtimeEnv.GITHUB_TOKEN || runtimeEnv.GH_TOKEN);
export const ULTRATECH_API_FALLBACK = '';
export const ULTRATECH_API_KEY = clean(runtimeEnv.ULTRATECH_API_KEY);
