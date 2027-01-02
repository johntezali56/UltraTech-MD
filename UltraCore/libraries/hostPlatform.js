import { runtimeEnv } from '../configuration/settings.js';
import { getCachedSettings } from './settingsCache.js';
import { updateSetting } from '../database/config.js';

const ULTRATECH_HOSTING_PREFIX = 'txhost';

export async function isUltraTechHosting() {
    const settings = await getCachedSettings();
    if (settings?.hostplatform === 'ultratechhosting') return true;

    const marker = (runtimeEnv.ULTRATECHHOSTING || '').toLowerCase().trim();
    const appName = (runtimeEnv.HEROKU_APP_NAME || '').toLowerCase();
    const detected = marker === '1' || marker === 'true' || appName.startsWith(ULTRATECH_HOSTING_PREFIX);

    if (detected) {
        try { await updateSetting('hostplatform', 'ultratechhosting'); } catch {}
        return true;
    }

    return false;
}

export async function detectHostingPlatform(fallbackLabel) {
    const hosted = await isUltraTechHosting();
    return hosted ? 'UltraTech-Hosting 🟣' : fallbackLabel;
}
