import { config } from '../configuration/settings.js';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');
const REPO = (config.githubRepo || 'johntezali56/UltraTech-MD')
    .replace(/^https?:\/\/github\.com\//, '')
    .replace(/\.git$/, '');

const STATE_KEY = 'update_alert';
const notifiedFile = path.join(ROOT_DIR, 'data', 'updateNotified.json');
const testFlagFile = path.join(ROOT_DIR, 'data', 'testUpdateAlert.json');
const commitMarkerFile = path.join(ROOT_DIR, '.ultratech_commit');

function readCurrentVersion() {
    try {
        const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
        return String(pkg.version || '0.0.0');
    } catch {
        return '0.0.0';
    }
}

function getLocalCommit() {
    try {
        if (fs.existsSync(commitMarkerFile)) {
            const saved = fs.readFileSync(commitMarkerFile, 'utf8').trim();
            if (saved) return saved;
        }
    } catch {}
    try {
        return execSync('git rev-parse HEAD', {
            cwd: ROOT_DIR,
            stdio: ['ignore', 'pipe', 'ignore']
        }).toString().trim();
    } catch {
        return null;
    }
}

function todayEAT() {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' });
}

function getBotJid(client) {
    const rawBot = client.user?.id || '';
    const decodedBot = client.decodeJid ? client.decodeJid(rawBot) : rawBot;
    if (!decodedBot) return '';
    return decodedBot.includes(':') ? decodedBot.split(':')[0] + '@s.whatsapp.net' : decodedBot;
}

function buildUpdateMessage(info) {
    const notes = info.notes ? `\n│ \n│ What's new:\n│ ${info.notes.slice(0, 1200).replace(/\n/g, '\n│ ')}` : '';
    let headline = `│ A new UltraTech-MD version is ready: *${info.latest}*\n│ Current version: *${info.current}*.`;
    if (!info.versionBump && info.commitChanged) {
        headline = `│ New UltraTech-MD changes are ready to install.\n│ Version: *${info.current}*`;
    }
    return `╭─❏ 「 UPDATE AVAILABLE 」\n${headline}${notes}\n│ \n│ Open the bot's private chat and use *.update* when you're ready.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;
}

function bumpPatch(version) {
    const parts = String(version || '0.0.0').replace(/^v/i, '').split('.').map((x) => parseInt(x, 10) || 0);
    while (parts.length < 3) parts.push(0);
    parts[2] += 1;
    return parts.join('.');
}

function defaultState() {
    return {
        currentVersion: '',
        latestVersion: '',
        isLatestVersion: true,
        lastNotifiedVersion: null,
        lastNotifiedCommit: null,
        lastNotifiedDate: null,
        lastCheckedAt: null,
        testArmed: false,
        testSentAt: null
    };
}

async function loadDb() {
    try {
        return await import('../database/config.js');
    } catch {
        return null;
    }
}

export async function getUpdateState() {
    try {
        const db = await loadDb();
        if (!db) return null;
        const settings = await db.getSettings();
        const raw = settings?.[STATE_KEY];
        if (!raw) return defaultState();
        const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return { ...defaultState(), ...obj };
    } catch {
        return null;
    }
}

async function saveUpdateState(state) {
    try {
        const db = await loadDb();
        if (!db) return false;
        await db.updateSetting(STATE_KEY, state);
        return true;
    } catch {
        return false;
    }
}

export async function armTestUpdateAlert() {
    const state = (await getUpdateState()) || defaultState();
    state.testArmed = true;
    await saveUpdateState(state);
    return state;
}

export function compareVersions(a, b) {
    const pa = String(a || '0').replace(/^v/i, '').split('.').map((x) => parseInt(x, 10) || 0);
    const pb = String(b || '0').replace(/^v/i, '').split('.').map((x) => parseInt(x, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const d = (pa[i] || 0) - (pb[i] || 0);
        if (d) return d;
    }
    return 0;
}

export async function checkForUpdate() {
    const current = readCurrentVersion();
    const localCommit = getLocalCommit();
    const headers = { 'User-Agent': 'UltraTech-MD', Accept: 'application/vnd.github+json' };

    let releaseVersion = '';
    let releaseNotes = '';
    let releaseUrl = '';
    let publishedAt = '';

    try {
        const relRes = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
            headers,
            signal: AbortSignal.timeout(15000)
        });
        if (relRes.ok) {
            const relData = await relRes.json();
            releaseVersion = String(relData.tag_name || '').replace(/^v/i, '');
            releaseNotes = String(relData.body || '').trim();
            releaseUrl = relData.html_url || '';
            publishedAt = relData.published_at || '';
        }
    } catch {}

    let mainVersion = '';
    try {
        const pkgRes = await fetch(`https://raw.githubusercontent.com/${REPO}/main/package.json`, {
            headers: { 'User-Agent': 'UltraTech-MD' },
            signal: AbortSignal.timeout(15000)
        });
        if (pkgRes.ok) {
            const pkgData = await pkgRes.json();
            mainVersion = String(pkgData.version || '').replace(/^v/i, '');
        }
    } catch {}

    let remoteCommit = null;
    let commitMessage = '';
    let commitUrl = '';
    let commitDate = '';

    try {
        const commitRes = await fetch(`https://api.github.com/repos/${REPO}/commits/main`, {
            headers,
            signal: AbortSignal.timeout(15000)
        });
        if (commitRes.ok) {
            const commitData = await commitRes.json();
            remoteCommit = commitData.sha || null;
            commitMessage = String(commitData.commit?.message || '').split('\n')[0].trim();
            commitUrl = commitData.html_url || '';
            commitDate = commitData.commit?.author?.date || '';
        }
    } catch {}

    if (!releaseVersion && !mainVersion && !remoteCommit) {
        throw new Error('Could not reach GitHub to check for updates');
    }

    let latest = current;
    if (releaseVersion && compareVersions(releaseVersion, latest) > 0) latest = releaseVersion;
    if (mainVersion && compareVersions(mainVersion, latest) > 0) latest = mainVersion;

    const versionBump = compareVersions(latest, current) > 0;
    const commitChanged = Boolean(remoteCommit && localCommit && remoteCommit !== localCommit);
    const updateAvailable = versionBump || commitChanged;

    let notes = releaseNotes;
    if (commitChanged && commitMessage) {
        const commitLine = `Latest commit (${remoteCommit.slice(0, 7)}): ${commitMessage}`;
        notes = notes ? `${commitLine}\n${notes}` : commitLine;
    }

    const url = versionBump && releaseUrl
        ? releaseUrl
        : commitUrl || `https://github.com/${REPO}`;

    return {
        current,
        latest,
        notes,
        url,
        publishedAt: publishedAt || commitDate,
        localCommit,
        remoteCommit,
        commitMessage,
        versionBump,
        commitChanged,
        updateAvailable,
        isLatestVersion: !updateAvailable
    };
}

function readNotified() {
    try {
        return JSON.parse(fs.readFileSync(notifiedFile, 'utf8'));
    } catch {
        return {};
    }
}

function writeNotified(obj) {
    try {
        fs.mkdirSync(path.dirname(notifiedFile), { recursive: true });
        fs.writeFileSync(notifiedFile, JSON.stringify(obj));
    } catch {}
}

export function updateSteps() {
    return [
        'Run .update in the bot chat — it pulls the latest code and restarts',
        'Or manually: download the latest files from github.com/johntezali56/UltraTech-MD',
        'Replace the bot files, keeping your Session folder, whatsasena.json and database folder',
        'Run npm install if package.json changed, then restart the bot'
    ];
}

export async function notifyOwnerOfUpdate(client) {
    let info;
    try {
        info = await checkForUpdate();
    } catch {
        return { checked: false };
    }

    const today = todayEAT();
    const notifyToken = info.remoteCommit || info.latest;
    const state = await getUpdateState();

    if (!state) {
        const notified = readNotified();
        if (!info.updateAvailable) return { checked: true, updateAvailable: false, isLatestVersion: true };
        if ((notified.token === notifyToken || notified.latest === info.latest) && notified.date === today) {
            return { checked: true, updateAvailable: true, alreadyNotified: true };
        }
        const botJid = getBotJid(client);
        if (!botJid) return { checked: true, updateAvailable: true };
        await client.sendMessage(botJid, { text: buildUpdateMessage(info) });
        writeNotified({ latest: info.latest, token: notifyToken, date: today });
        return { checked: true, updateAvailable: true, notified: true };
    }

    state.currentVersion = info.current;
    state.latestVersion = info.latest;
    state.isLatestVersion = info.isLatestVersion;
    state.lastCheckedAt = new Date().toISOString();

    if (!info.updateAvailable) {
        await saveUpdateState(state);
        return {
            checked: true,
            updateAvailable: false,
            isLatestVersion: true,
            currentVersion: info.current,
            latestVersion: info.latest
        };
    }

    const sameVersion = info.versionBump && state.lastNotifiedVersion === info.latest;
    const sameCommit = info.remoteCommit && state.lastNotifiedCommit === info.remoteCommit;
    const sameReleaseWithoutCommit = sameVersion && !info.remoteCommit && state.lastNotifiedDate === today;

    if ((sameVersion && sameCommit) || sameReleaseWithoutCommit) {
        await saveUpdateState(state);
        return { checked: true, updateAvailable: true, alreadyNotified: true, lastNotifiedDate: today };
    }

    const botJid = getBotJid(client);
    if (!botJid) return { checked: true, updateAvailable: true };

    await client.sendMessage(botJid, { text: buildUpdateMessage(info) });
    state.lastNotifiedVersion = info.latest;
    state.lastNotifiedCommit = info.remoteCommit || null;
    state.lastNotifiedDate = today;
    await saveUpdateState(state);

    return {
        checked: true,
        updateAvailable: true,
        notified: true,
        lastNotifiedDate: today,
        versionBump: info.versionBump,
        commitChanged: info.commitChanged
    };
}

export async function maybeSendTestUpdateAlert(client) {
    let fileArmed = false;
    try {
        fileArmed = !!JSON.parse(fs.readFileSync(testFlagFile, 'utf8')).armed;
    } catch {
        fileArmed = false;
    }
    if (fileArmed) {
        try { fs.unlinkSync(testFlagFile); } catch {}
    }

    const state = await getUpdateState();
    const armed = fileArmed || !!state?.testArmed;
    if (!armed) return { sent: false };

    if (state) {
        state.testArmed = false;
        state.testSentAt = new Date().toISOString();
        await saveUpdateState(state);
    }

    const current = readCurrentVersion();
    let notes = '';
    let url = `https://github.com/${REPO}`;
    try {
        const live = await checkForUpdate();
        notes = live.notes || '';
        url = live.url || url;
    } catch {}

    const info = {
        current,
        latest: bumpPatch(current),
        notes,
        url,
        versionBump: true,
        commitChanged: false,
        updateAvailable: true
    };

    const botJid = getBotJid(client);
    if (!botJid) return { sent: false };
    await client.sendMessage(botJid, { text: buildUpdateMessage(info) });
    return { sent: true, current, latest: info.latest };
}
