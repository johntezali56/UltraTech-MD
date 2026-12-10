import '../configuration/loadEnvironment.js';
import { resolveSenderJid } from './lidResolver.js';

const normalize = (value) => {
  const raw = String(value || '').trim();
  if (!raw || raw.endsWith('@lid')) return '';
  const number = raw.split('@')[0].split(':')[0].replace(/\D/g, '');
  return number.length >= 7 && number.length <= 15 ? number : '';
};

// Prefer the dedicated developer number; fall back to the configured bot owner
// so first-time setup can use the private .setenv command without server access.
const authorizedNumber = normalize(process.env.DEVELOPER_NUMBER || process.env.NUMBER || process.env.OWNER_NUMBER || '');

export async function isAuthorizedDeveloper(message, client = null) {
  if (!authorizedNumber) return false;
  const directCandidates = [message?.sender, message?.key?.participant, message?.key?.participantAlt];
  if (directCandidates.some((candidate) => normalize(candidate) === authorizedNumber)) return true;

  const rawSender = directCandidates.find((candidate) => String(candidate || '').endsWith('@lid'));
  if (!rawSender || !client) return false;
  try {
    const resolved = await resolveSenderJid(rawSender, message?.chat || message?.key?.remoteJid || '', client, message?.key);
    return normalize(resolved) === authorizedNumber;
  } catch {
    return false;
  }
}

export async function developerGuard(context, next) {
  const { m } = context;
  if (!(await isAuthorizedDeveloper(m, context?.client))) {
    console.warn('[SECURITY] Unauthorized developer command attempt:', String(context?.commandName || context?.command || 'developer command'));
    try { await m?.reply?.('╭─❏ 「 ACCESS DENIED 」\n│ This is a private UltraTech-MD developer command.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃'); } catch {}
    return;
  }
  return next();
}

export default developerGuard;

let publicUpdateAt = 0;
let publicRestartAt = 0;

export async function publicUpdateGuard(context, next) {
  const { m, args = [], Owner } = context;
  const mode = String(args?.[0] || '').toLowerCase();
  if (!Owner) {
    try { await m?.reply?.('╭─❏ 「 ACCESS DENIED 」\n│ Update controls are reserved for the bot owner.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃'); } catch {}
    return;
  }
  if ((mode === 'force' || mode === 'baileys') && !Owner) {
    try { await m?.reply?.('╭─❏ 「 ACCESS DENIED 」\n│ Force updates and Baileys changes are owner-only.\n│ Use .update for the standard bot update.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃'); } catch {}
    return;
  }
  const now = Date.now();
  if (now - publicUpdateAt < 90_000) {
    try { await m?.reply?.('An update check or installation was started recently. Please wait before trying again.'); } catch {}
    return;
  }
  publicUpdateAt = now;
  return next();
}

export async function publicRestartGuard(context, next) {
  const { m, args = [], Owner } = context;
  if (!Owner) {
    try { await m?.reply?.('╭─❏ 「 ACCESS DENIED 」\n│ Restart controls are reserved for the bot owner.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃'); } catch {}
    return;
  }
  if (String(args?.[0] || '').toLowerCase() !== 'confirm') {
    try { await m?.reply?.('This restarts UltraTech-MD for everyone. To confirm, send .restart confirm.'); } catch {}
    return;
  }
  const now = Date.now();
  if (now - publicRestartAt < 90_000) {
    try { await m?.reply?.('A restart was requested recently. Please wait before trying again.'); } catch {}
    return;
  }
  publicRestartAt = now;
  return next();
}
