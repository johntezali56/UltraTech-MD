import { config } from '../configuration/settings.js';
import { resolveTargetJid } from '../libraries/lidResolver.js';

const OWNER_NUMBER = String(config.ownerNumber || '').replace(/\D/g, '');
const numberOf = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');
const MAX_CACHE = 500;
const RETRY_COOLDOWN_MS = 30_000;
const handled = new Map();
const inFlight = new Set();

function remember(number) {
    handled.set(number, Date.now());
    if (handled.size > MAX_CACHE) handled.delete(handled.keys().next().value);
}

function recentlyHandled(number) {
    const timestamp = handled.get(number);
    if (!timestamp) return false;
    if (Date.now() - timestamp <= RETRY_COOLDOWN_MS) return true;
    handled.delete(number);
    return false;
}

export default async function antiDm(client, m, isPrivileged, settings) {
    try {
        if (!m?.chat || m.isGroup || m.key?.fromMe) return;
        if (m.chat === 'status@broadcast' || m.chat.includes('@broadcast') || m.chat.includes('@newsletter')) return;
        if (!settings?.antidm || isPrivileged) return;

        const senderNumber = numberOf(m.sender);
        if (!senderNumber || (OWNER_NUMBER && senderNumber === OWNER_NUMBER)) return;
        if (recentlyHandled(senderNumber) || inFlight.has(senderNumber)) return;
        inFlight.add(senderNumber);

        try {
            let target = m.sender;
            try { target = resolveTargetJid(m.sender, []) || m.sender; } catch {}
            const botJid = client.decodeJid ? client.decodeJid(client.user?.id) : client.user?.id;
            if (!target || numberOf(target) === numberOf(botJid)) return;
            await client.updateBlockStatus(target, 'block');
            remember(senderNumber);
        } catch (error) {
            console.log('[ANTIDM] Block request failed:', error.message);
            remember(senderNumber);
        } finally {
            setTimeout(() => inFlight.delete(senderNumber), RETRY_COOLDOWN_MS);
        }
    } catch (error) {
        console.log('[ANTIDM] Handler error:', error.message);
    }
}
