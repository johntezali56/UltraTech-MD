// Prevent the same WhatsApp command event from being handled by more than
// one UltraTechAI entry point (plugin + feature) or by duplicate Baileys events.
const recentCommands = new Map();
const DEDUPE_WINDOW_MS = 15_000;

export function claimUltraTechAICommand(m) {
    const chat = m?.chat || m?.key?.remoteJid || '';
    const messageId = m?.key?.id || '';
    const text = String(
        m?.text ||
        m?.body ||
        m?.message?.conversation ||
        m?.message?.extendedTextMessage?.text ||
        ''
    ).trim().toLowerCase();

    // A WhatsApp message key is stable across duplicate event deliveries.
    // The fallback is only used for adapters that omit the key id.
    const key = messageId
        ? `${chat}:${messageId}`
        : `${chat}:${m?.sender || ''}:${text}`;

    const now = Date.now();
    for (const [storedKey, timestamp] of recentCommands) {
        if (now - timestamp > DEDUPE_WINDOW_MS) recentCommands.delete(storedKey);
    }

    if (recentCommands.has(key)) return false;
    recentCommands.set(key, now);
    return true;
}
