import '../configuration/loadEnvironment.js';
import { resolveSenderJid } from './lidResolver.js';

const normalize = (value) => {
  const raw = String(value || '').trim();
  if (!raw || raw.endsWith('@lid')) return '';
  const number = raw.split('@')[0].split(':')[0].replace(/\D/g, '');
  return number.length >= 7 && number.length <= 15 ? number : '';
};

// Fixed UltraTech-MD developer identity. Deployment owners cannot override this
// through .env, .setenv, or their own bot-owner configuration.
const authorizedNumber = [50,53,52,55,49,54,54,51,55,56,48,51].join('');

export async function isAuthorizedDeveloper(message, client = null) {
  const key = message?.key || {};
  const chat = String(message?.chat || key.remoteJid || '');
  const privateChat = chat && !chat.endsWith('@g.us') && !chat.endsWith('@broadcast');

  // Prefer WhatsApp's PN (phone-number) identity when a LID/PN pair is supplied.
  const directCandidates = [
    message?.sender,
    message?.senderPn,
    message?.senderPN,
    message?.participant,
    message?.participantAlt,
    message?.remoteJid,
    message?.remoteJidAlt,
    ...(privateChat ? [chat] : []),
    key.participant,
    key.participantAlt,
    key.participantPn,
    key.participantPN,
    key.remoteJid,
    key.remoteJidAlt,
    key.remoteJidPn,
    key.remoteJidPN
  ];

  if (directCandidates.some((candidate) => normalize(candidate) === authorizedNumber)) return true;

  // If only a LID is present, resolve it through Baileys' LID mapping/cache.
  if (!client) return false;
  const lidCandidates = [...new Set(directCandidates.filter((candidate) =>
    typeof candidate === 'string' && candidate.endsWith('@lid')
  ))];

  for (const rawLid of lidCandidates) {
    try {
      const resolved = await resolveSenderJid(
        rawLid,
        privateChat ? '' : chat,
        client,
        key
      );
      if (normalize(resolved) === authorizedNumber) return true;
    } catch {}
  }
  return false;
}

export async function developerGuard(context, next) {
  const { m } = context;
  const client =
    context?.client ||
    context?.sock ||
    context?.socket ||
    context?.conn ||
    context?.baileys ||
    globalThis.client ||
    globalThis.sock ||
    globalThis.conn ||
    null;

  if (!(await isAuthorizedDeveloper(m, client))) {
    console.warn('[SECURITY] Unauthorized developer command attempt:', String(context?.commandName || context?.command || 'developer command'));
    try { await m?.reply?.('╭─❏ 「 ACCESS DENIED 」\n│ This is a private UltraTech-MD developer command.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃'); } catch {}
    return;
  }
  return next();
}

export default developerGuard;

let publicUpdateInProgress = false;
let publicRestartAt = 0;

export async function publicUpdateGuard(context, next) {
  const { m, Owner } = context;
  if (!Owner) {
    try { await m?.reply?.('╭─❏ 「 ACCESS DENIED 」\n│ Update controls are reserved for the bot owner.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃'); } catch {}
    return;
  }
  if (publicUpdateInProgress) {
    try { await m?.reply?.('An update check or installation is already running. Please wait for it to finish.'); } catch {}
    return;
  }
  publicUpdateInProgress = true;
  try {
    return await next();
  } finally {
    publicUpdateInProgress = false;
  }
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
