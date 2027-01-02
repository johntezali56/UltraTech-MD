// Run: node check-keys.js   (keep this file next to credentials.js). Never prints keys.
import * as k from './credentials.js';

async function test(name, url, key, header = 'Authorization') {
  if (!key) return console.log(`${name}: no key loaded`);
  try {
    const res = await fetch(url, {
      headers: { [header]: header === 'Authorization' ? `Bearer ${key}` : key },
      signal: AbortSignal.timeout(15000)
    });
    const data = await res.json().catch(() => ({}));
    const reason = data.errors?.[0]?.message || data.error?.message || data.error || '';
    console.log(`${name}: ${res.status} ${res.ok ? 'OK' : reason} (key ends ...${key.slice(-4)})`);
  } catch (error) {
    console.log(`${name}: ${error.message}`);
  }
}

const account = k.CLOUDFLARE_ACCOUNT_ID;
await test('Cloudflare token', 'https://api.cloudflare.com/client/v4/user/tokens/verify', k.CLOUDFLARE_API_TOKEN);
await test('Cloudflare Workers AI', `https://api.cloudflare.com/client/v4/accounts/${account}/ai/models/search?per_page=1`, k.CLOUDFLARE_API_TOKEN);
await test('Gemini', 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', k.GEMINI_API_KEY, 'x-goog-api-key');
await test('Grok', 'https://api.x.ai/v1/models', k.XAI_API_KEY);
