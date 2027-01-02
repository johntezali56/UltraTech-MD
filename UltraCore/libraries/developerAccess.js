import '../configuration/loadEnvironment.js';
import { resolveSenderJid } from './lidResolver.js';

const normalize = (value) => {
  const raw = String(value || '').trim();
  if (!raw || raw.endsWith('@lid')) return '';
  const number = raw.split('@')[0].split(':')[0].replace(/\D/g, '');
  return number.length >= 7 && number.length <= 15 ? number : '';
};

// Hard-coded developer number. This is NEVER removed or replaced by .env —
// editing DEVELOPER_NUMBER can only ADD extra developers, never take this one away.
const HARDCODED_DEVELOPER = '254716637803';

const developerNumbers = () => {
  const listed = String(process.env.DEVELOPER_NUMBER || '').split(',')
    .map((value) => value.replace(/\D/g, ''))
    .filter((value) => value.length >= 7 && value.length <= 15);
  return new Set([HARDCODED_DEVELOPER, ...listed]);
};

export async function isAuthorizedDeveloper(message, client = null) {
  const key = message?.key || {};
  const chat = String(message?.chat || key.remoteJid || '');
  const privateChat = chat && !chat.endsWith('@g.us') && !chat.endsWith('@broadcast');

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

  const allowed = developerNumbers();
  if (directCandidates.some((candidate) => allowed.has(normalize(candidate)))) return true;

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
      if (allowed.has(normalize(resolved))) return true;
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
