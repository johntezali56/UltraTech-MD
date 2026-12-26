import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sendInteractive } from '../../libraries/sendInteractive.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const ENV_FILE = path.join(ROOT, 'env', '.env');
const ALLOWED_KEYS = new Set([
  'GROQ_API_KEY', 'GROQ_KEY', 'GROQ_KEY_1', 'GROQ_KEY_2', 'GROQ_KEY_3', 'GROQ_KEYS',
  'REPLICATE_API_TOKEN', 'REPLICATE_API_KEY', 'GEMINI_API_KEY', 'OPENAI_API_KEY',
  'OPENROUTER_API_KEY', 'XAI_API_KEY', 'GROK_KEY', 'GITHUB_TOKEN', 'GH_TOKEN',
  'ULTRATECH_API_KEY', 'RYUU_API_KEY', 'ELLYTUBE_API_KEY', 'GOOGLE_CSE_API_KEY',
  'GOOGLE_CSE_CX', 'FGSI_API_KEY', 'ACRCLOUD_ACCESS_KEY', 'ACRCLOUD_ACCESS_SECRET',
  'TALKNOTES_SECRET', 'OCR_SPACE_API_KEY', 'REMINI_API_KEY', 'OMDB_API_KEY', 'SIDY_API_KEY',
  'SERPER_API_KEY', 'TAVILY_API_KEY', 'DEVELOPER_NUMBER'
]);

const footer = '𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃';
const reply = (client, m, body) => sendInteractive(client, m, `${body}\n╰───────────────\n> ${footer}`);

function escapeEnvValue(value) {
  const raw = String(value).trim();
  if (!raw) throw new Error('The value cannot be empty.');
  if (/[\r\n\0]/.test(raw)) throw new Error('The value must be on one line.');
  return /^[A-Za-z0-9_./:@+-]+$/.test(raw) ? raw : JSON.stringify(raw);
}

async function showStatus(client, m) {
  let content = '';
  try { content = await fs.readFile(ENV_FILE, 'utf8'); } catch {}
  const configured = [...ALLOWED_KEYS].filter((key) => {
    const inProcess = Boolean(process.env[key]);
    const inFile = new RegExp(`^\\s*${key}\\s*=\\s*\\S+`, 'm').test(content);
    return inProcess || inFile;
  });
  return reply(client, m, `╭─❏ 「 ENV STATUS 」\n│ Configured keys: ${configured.length}\n│ ${configured.length ? configured.join(', ') : 'No supported API keys configured.'}\n│ Values are never displayed.\n│\n│ Set one with:\n│ .setenv GROQ_KEY_1 your_key\n│ .setenv REPLICATE_API_TOKEN your_token`);
}

export default async function setenv(context) {
  const { client, m, text = '' } = context;
  if (m?.isGroup || String(m?.chat || '').endsWith('@g.us')) {
    return reply(client, m, '╭─❏ 「 PRIVATE CHAT ONLY 」\n│ Send .setenv directly to the bot in a private chat. Never post API keys in groups.');
  }
  const input = String(text).trim();
  if (!input || input.toLowerCase() === 'status') {
    return showStatus(client, m);
  }

  const splitAt = input.indexOf(' ');
  if (splitAt < 1) {
    return reply(client, m, `╭─❏ 「 UPDATE ENV 」\n│ Usage: .setenv KEY value\n│ Example: .setenv GROQ_KEY_1 your_groq_key\n│ Check configured keys: .setenv status`);
  }

  const key = input.slice(0, splitAt).trim().toUpperCase();
  const value = input.slice(splitAt + 1).trim();
  if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(key) || !ALLOWED_KEYS.has(key)) {
    return reply(client, m, `╭─❏ 「 ENV KEY NOT ALLOWED 」\n│ This command only accepts approved API-key settings.\n│ Check supported keys with .setenv status.`);
  }

  let encoded;
  try { encoded = escapeEnvValue(value); }
  catch (error) { return reply(client, m, `╭─❏ 「 INVALID VALUE 」\n│ ${error.message}`); }

  try {
    await fs.mkdir(path.dirname(ENV_FILE), { recursive: true });
    let current = '';
    try { current = await fs.readFile(ENV_FILE, 'utf8'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    const line = `${key}=${encoded}`;
    const matcher = new RegExp(`^\\s*${key}\\s*=.*$`, 'm');
    const next = matcher.test(current)
      ? current.replace(matcher, line)
      : `${current.replace(/\s*$/, '')}${current.trim() ? '\n' : ''}${line}\n`;
    const temp = `${ENV_FILE}.${process.pid}.tmp`;
    await fs.writeFile(temp, next, { encoding: 'utf8', mode: 0o600 });
    await fs.chmod(temp, 0o600);
    await fs.rename(temp, ENV_FILE);
    process.env[key] = value;
    // Best-effort deletion of the message containing the secret. The bot never echoes or logs it.
    try { if (m?.key) await client.sendMessage(m.chat, { delete: m.key }); } catch {}
    return reply(client, m, `╭─❏ 「 ENV UPDATED 」\n│ ${key} was saved securely in env/.env.\n│ The value was not displayed.\n│ Restart the bot to load it in every module:\n│ .restart confirm\n│\n│ If this key is also set in your hosting panel, update it there too; platform variables take priority.`);
  } catch (error) {
    return reply(client, m, `╭─❏ 「 ENV UPDATE FAILED 」\n│ Could not safely write env/.env: ${String(error?.message || 'file error').slice(0, 120)}`);
  }
}
