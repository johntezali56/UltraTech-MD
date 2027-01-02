import { runtimeEnv } from '../configuration/settings.js';
import { getCachedSettings } from './settingsCache.js';

export async function getDeviceMode() {
    try {
        const settings = await getCachedSettings();
        const val = (settings?.device || runtimeEnv.DEVICE || 'default').toLowerCase().trim();
        return val === 'ios' ? 'ios' : 'android';
    } catch {
        const envVal = (runtimeEnv.DEVICE || 'default').toLowerCase().trim();
        return envVal === 'ios' ? 'ios' : 'android';
    }
}
