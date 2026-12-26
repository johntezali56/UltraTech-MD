import { runtimeEnv } from './configuration/settings.js';

const getEnv = (key) => process.env[key] ?? runtimeEnv[key];
const clean = (value) => {
  const cleaned = String(value || '').trim().replace(/^["']|["']$/g, '');
  if (!cleaned || /^(?:x{3,}|PASTE_|paste[_ -]|put your|your[_ -]|change[_ -]?me|placeholder)/i.test(cleaned)) {
    return '';
  }
  return cleaned;
};

].map(clean).filter(Boolean);



export function markKeyFailed(key) {
  const cleaned = clean(key);
}

  const now = Date.now();
      return candidate;
    }
  }
  return fallback;
}

export const AI_PROVIDER_PRIORITY = (
  clean(getEnv('AI_PROVIDER_PRIORITY') || getEnv('AI_PROVIDER')) ||
)
  .split(',')
  .map((p) => p.trim().toLowerCase())
  .map((p) => (p === 'xai' ? 'grok' : p))
  .filter(Boolean);

export const XAI_API_KEY = clean(getEnv('XAI_API_KEY') || getEnv('GROK_API_KEY') || getEnv('GROK_KEY'));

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
export const OPENROUTER_MODEL = clean(getEnv('OPENROUTER_MODEL')) || 'openai/gpt-oss-120b';
export const GEMINI_MODEL = clean(getEnv('GEMINI_MODEL')) || 'gemini-3.8-flash';
export const GITHUB_TOKEN = clean(getEnv('GITHUB_TOKEN') || getEnv('GH_TOKEN'));
export const ULTRATECH_API_FALLBACK = '';
export const ULTRATECH_API_KEY = clean(getEnv('ULTRATECH_API_KEY'));
