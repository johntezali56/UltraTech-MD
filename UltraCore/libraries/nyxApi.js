import { runtimeEnv } from '../configuration/settings.js';

const NYX_BASE = 'https://apis.nyxtechs.net';
const DEFAULT_TIMEOUT = 60_000;

function getApiKey() {
  const key = String(runtimeEnv.NYX_API_KEY || process.env.NYX_API_KEY || 'nyx_dbd357ab78b34c34a80cea6b').trim();
  if (!key) {
    throw new Error('Nyx API key is not configured. Add NYX_API_KEY to env/.env or your hosting environment, then restart the bot.');
  }
  return key;
}

async function nyxGetJson(endpoint, params = {}, timeout = DEFAULT_TIMEOUT) {
  const query = new URLSearchParams({
    apikey: getApiKey(),
    ...Object.fromEntries(
      Object.entries(params).map(([key, value]) => [key, String(value ?? '')])
    )
  });

  let response;
  try {
    response = await fetch(`${NYX_BASE}${endpoint}?${query}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeout)
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new Error('Nyx API request timed out. Please try again.');
    }
    throw new Error(`Could not reach Nyx API: ${error?.message || 'network error'}`);
  }

  const body = await response.text();
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    throw new Error(`Nyx API returned invalid JSON (HTTP ${response.status}).`);
  }

  if (!response.ok || data?.success === false) {
    const reason = typeof data?.error === 'string' ? data.error : '';
    throw new Error(reason || `Nyx API request failed (HTTP ${response.status}).`);
  }

  return data;
}

export async function nyxWormgpt(prompt, { timeout = DEFAULT_TIMEOUT } = {}) {
  const input = String(prompt || '').trim();
  if (!input) throw new Error('Please provide a prompt.');

  const data = await nyxGetJson('/api/ai/wormgpt', { prompt: input }, timeout);
  const reply = typeof data?.response === 'string' ? data.response.trim() : '';

  if (!reply) throw new Error('Nyx WormGPT returned an empty response.');
  return reply;
}

export default { nyxWormgpt };
