import './loadEnvironment.js';

export const runtimeEnv = Object.freeze({ ...process.env });

const cleanNumber = (value) => { const raw = String(value || '').trim(); if (!raw || /[xX]/.test(raw)) return ''; return raw.replace(/\D/g, '').slice(-15); };
const validModes = new Set(['public', 'private']);
const validPresence = new Set(['online', 'typing', 'recording', 'off']);
const modeInput = String(process.env.MODE || 'private').toLowerCase();
const presenceInput = String(process.env.PRESENCE || 'online').toLowerCase();

export const config = Object.freeze({
  session: String(process.env.SESSION || '').trim(),
  ownerNumber: cleanNumber(process.env.NUMBER || process.env.OWNER_NUMBER || '254XXXXXXXXX'),
  ownerName: String(process.env.NAME || process.env.OWNER_NAME || 'Ali').trim(),
  mode: validModes.has(modeInput) ? modeInput : 'private',
  presence: validPresence.has(presenceInput) ? presenceInput : 'online',
  aiProviderPriority: String(process.env.AI_PROVIDER_PRIORITY || process.env.AI_PROVIDER || 'cloudflare,gemini,grok,groq').trim(),
  prefix: String(process.env.PREFIX || '.'),
  botName: String(process.env.BOT_NAME || process.env.BOTNAME || 'UltraTech-MD').trim(),
  port: Math.max(1, Math.min(65535, Number.parseInt(process.env.PORT || '20343', 10) || 20343)),
  device: String(process.env.DEVICE || 'default'),
  packName: String(process.env.PACKNAME || 'UltraTech-MD'),
  author: String(process.env.AUTHOR || process.env.NAME || 'Ali'),
  alwaysOnline: String(process.env.ALWAYS_ONLINE || 'false').toLowerCase() === 'true',
  herokuAppName: String(process.env.HEROKU_APP_NAME || ''),
  githubRepo: String(process.env.GITHUB_REPO || 'johntezali56/UltraTech-MD'),
  timezone: String(process.env.BOT_TIMEZONE || process.env.TZ || 'Africa/Nairobi').trim(),
});

const session = config.session;
const mycode = String(process.env.CODE || config.ownerNumber.slice(0, 3) || '254');
const botname = config.botName;
const herokuAppName = config.herokuAppName;
function getHerokuApiKey() { return process.env.HEROKU_API_KEY || ''; }

export { session, mycode, botname, herokuAppName, getHerokuApiKey };
