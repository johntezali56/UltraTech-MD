import { runtimeEnv } from './configuration/settings.js';

const getEnv = (key) => process.env[key] ?? runtimeEnv[key];

const clean = (value) => {
  const cleaned = String(value || '').trim().replace(/^["']|["']$/g, '');
  if (
    !cleaned ||
    /^(?:x{3,}|PASTE_|paste[_ -]|put your|your[_ -]|change[_ -]?me|placeholder)/i.test(cleaned)
  ) {
    return '';
  }
  return cleaned;
};

// GROQ key pool with round-robin selection and a five-minute failure cooldown.
const groqKeys = [
  getEnv('GROQ_API_KEY'),
  getEnv('GROQ_KEY'),
  getEnv('GROQ_KEY_1'),
  getEnv('GROQ_KEY_2'),
  getEnv('GROQ_KEY_3'),
  ...String(getEnv('GROQ_KEYS') || '').split(',')
]
  .map(clean)
  .filter(Boolean);

export const GROQ_API_KEYS = [...new Set(groqKeys)];
export const GROQ_API_KEY = GROQ_API_KEYS[0] || '';

let groqIndex = 0;
const failedGroqKeys = new Map();
const GROQ_COOLDOWN_MS = 5 * 60 * 1000;

export function markKeyFailed(key) {
  const cleaned = clean(key);
  if (cleaned) failedGroqKeys.set(cleaned, Date.now());
}

export function getNextGroqKey() {
  if (!GROQ_API_KEYS.length) return '';

  const now = Date.now();

  for (let i = 0; i < GROQ_API_KEYS.length; i++) {
    const index = (groqIndex + i) % GROQ_API_KEYS.length;
    const candidate = GROQ_API_KEYS[index];
    const failedAt = failedGroqKeys.get(candidate) || 0;

    if (!failedAt || now - failedAt > GROQ_COOLDOWN_MS) {
      groqIndex = (index + 1) % GROQ_API_KEYS.length;
      return candidate;
    }
  }

  // All keys are cooling down; cycle to one rather than disabling the provider.
  const fallback = GROQ_API_KEYS[groqIndex % GROQ_API_KEYS.length];
  groqIndex = (groqIndex + 1) % GROQ_API_KEYS.length;
  return fallback;
}

// Default provider order: Cloudflare, Gemini, Grok, then Groq.
export const AI_PROVIDER_PRIORITY = (
  clean(getEnv('AI_PROVIDER_PRIORITY') || getEnv('AI_PROVIDER')) ||
  'cloudflare,gemini,grok,groq'
)
  .split(',')
  .map((provider) => provider.trim().toLowerCase())
  .map((provider) => (provider === 'xai' ? 'grok' : provider))
  .filter(Boolean);

export const XAI_API_KEY = clean(
  getEnv('XAI_API_KEY') || getEnv('GROK_API_KEY') || getEnv('GROK_KEY')
);

export const OPENROUTER_API_KEY = clean(getEnv('OPENROUTER_API_KEY'));
export const GEMINI_API_KEY = clean(getEnv('GEMINI_API_KEY'));
export const OPENAI_API_KEY = clean(getEnv('OPENAI_API_KEY'));

export const CLOUDFLARE_API_TOKEN = clean(
  getEnv('CLOUDFLARE_API_TOKEN') ||
  getEnv('CLOUDFLARE_API_KEY') ||
  getEnv('CF_API_TOKEN')
);
export const CLOUDFLARE_ACCOUNT_ID = clean(
  getEnv('CLOUDFLARE_ACCOUNT_ID') ||
  getEnv('CF_ACCOUNT_ID')
);
export const CLOUDFLARE_MODEL = clean(
  getEnv('CLOUDFLARE_AI_MODEL') ||
  getEnv('CLOUDFLARE_MODEL')
);

export const SERPER_API_KEY = clean(getEnv('SERPER_API_KEY'));
export const TAVILY_API_KEY = clean(getEnv('TAVILY_API_KEY'));
export const OPENROUTER_MODEL =
  clean(getEnv('OPENROUTER_MODEL')) || 'openai/gpt-oss-120b';
export const GEMINI_MODEL =
  clean(getEnv('GEMINI_MODEL')) || 'gemini-3.8-flash';
export const GITHUB_TOKEN = clean(getEnv('GITHUB_TOKEN') || getEnv('GH_TOKEN'));
export const ULTRATECH_API_FALLBACK = '';
export const ULTRATECH_API_KEY = clean(getEnv('ULTRATECH_API_KEY'));
