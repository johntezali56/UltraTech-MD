// Anti-DM: blocks non-owner users who message the bot directly in private chat.
//
// Unlike Toxic-MD's lib/antidm.js, this version carries no hardcoded third-party
// exemption (no DEV_NUMBER/DEV_USERNAME belonging to someone else). The only
// identities ever exempted are this deployment's own owner/sudo/bot-itself,
// via the same `Owner` flag every other privileged feature in this codebase
// already uses (computed in runtime/ultratech.js from config.ownerNumber,
// the sudo_users table, and the bot's own number — see UltraCore/features/owner/block.js
// for the same pattern). It also reuses UltraTech's own resolveTargetJid
// (lidResolver.js) for identity resolution instead of porting Toxic's
// targetResolver.js/usernameResolver-based matching.
import { config } from '../configuration/settings.js';
import { resolveTargetJid } from '../libraries/lidResolver.js';

const DEV_NUMBER = config.ownerNumber; // this bot's own configured owner, not a third party
const _num = (jid) => (jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');

// Local in-memory cooldown/dedupe only (no local "shadow blocklist" fallback
// like Toxic's addLocalBlock/muteArchiveChat — if the real WhatsApp block
// call fails, we just retry after the cooldown rather than silently treating
// the chat as blocked when it may not be).
const MAX_CACHE = 500;
const RETRY_COOLDOWN_MS = 30_000;
const _blocked = new Map(); // num -> timestamp last handled
const _inFlight = new Set();

function _remember(num) {
    _blocked.set(num, Date.now());
    if (_blocked.size > MAX_CACHE) {
        const oldestKey = _blocked.keys().next().value;
        _blocked.delete(oldestKey);
    }
}

function _recentlyHandled(num) {
    const ts = _blocked.get(num);
    if (!ts) return false;
    if (Date.now() - ts > RETRY_COOLDOWN_MS) {
        _blocked.delete(num);
        return false;
    }
    return true;
}

export default async (client, m, Owner, settings) => {
    try {
        if (!m || !m.chat) return;
        if (m.isGroup) return; // DM-only feature
        if (m.chat === 'status@broadcast') return;
        if (m.chat.includes('@broadcast') || m.chat.includes('@newsletter')) return;
        if (m.key?.fromMe) return;
        if (!settings?.antidm) return; // off by default, opt-in via Settings toggle

        if (Owner) return; // this deployment's own owner/sudo/itself — never block

        const senderNum = _num(m.sender);
        if (!senderNum) return;
        if (senderNum === DEV_NUMBER) return; // this bot's own owner number

        if (_recentlyHandled(senderNum) || _inFlight.has(senderNum)) return;
        _inFlight.add(senderNum);

        try {
            let blockJid = m.sender;
            try {
                blockJid = resolveTargetJid(m.sender, []) || m.sender;
            } catch {}

            const botRaw = client.decodeJid ? client.decodeJid(client.user.id) : (client.user?.id || '');
            if (_num(blockJid) === _num(botRaw)) return; // never block the bot's own number

            await client.updateBlockStatus(blockJid, 'block');
            _remember(senderNum);
        } catch (e) {
            // already blocked / transient failure — cool down before retrying
            _remember(senderNum);
        } finally {
            setTimeout(() => _inFlight.delete(senderNum), RETRY_COOLDOWN_MS);
        }
    } catch (e) {}
};
