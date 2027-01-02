import { runtimeEnv } from '../../configuration/settings.js';
import { publicUpdateGuard } from '../../libraries/developerAccess.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';
import { checkForUpdate } from '../../libraries/updateChecker.js';
import { herokuAppName, getHerokuApiKey } from '../../configuration/settings.js';
import { exec } from 'child_process';
import { promisify } from 'util';
import crypto from 'crypto';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { ButtonV2 } from '@whiskeysockets/baileys';
import { wipeCacheDirs } from '../../libraries/cacheDirs.js';

const execAsync = promisify(exec);
const fmt = (msg) => `╭─❏ 「 UPDATE」\n│ ${msg}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;
const repoSetting = String(runtimeEnv.GITHUB_REPO || 'johntezali56/UltraTech-MD').replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '');
const REPO = ['johntezali56/ultra-md'].includes(repoSetting.toLowerCase()) ? 'johntezali56/UltraTech-MD' : repoSetting;
const SKIP = new Set(['.git', 'node_modules', '.env', 'config.env', 'session.json', 'creds.json', 'auth', 'Session', 'session', '.ultratech_commit', '.ultratech_update', '.ultratech_update.zip', '.ultratech_language_initialized']);
const COMMIT_TRACK_FILE = '.ultratech_commit';
const UPDATE_NOTICE_FILE = path.join(process.cwd(), '.ultratech_update_notice.json');
async function sendUpdateButtons(client, chat, text, prefix = '.') {
    const imagePath = path.join(process.cwd(), 'UltraCore', 'ultramd.jpg');
    let image = null;
    try { if (fs.existsSync(imagePath)) image = fs.readFileSync(imagePath); } catch {}
    const buttons = new ButtonV2(client);
    buttons.setBody(text).setFooter('Choose when to install');
    if (image) buttons.setThumbnail(image);
    buttons.addButton('⬇️ Update now', `${prefix}updatenow`)
        .addButton('⏳ Later', `${prefix}updatelater`);
    return buttons.send(chat, { userJid: client.user?.id || '' });
}
let idleRestartInterval = null;
const IDLE_RESTART_MS = 30 * 60 * 1000;
function scheduleIdleRestart(client, chat) {
    if (idleRestartInterval) clearInterval(idleRestartInterval);
    globalThis.ultratechRestartPending = true;
    globalThis.ultratechLastActivityAt = Date.now();
    idleRestartInterval = setInterval(async () => {
        const lastActivity = Number(globalThis.ultratechLastActivityAt || Date.now());
        if (Date.now() - lastActivity < IDLE_RESTART_MS || !globalThis.ultratechRestartPending) return;
        clearInterval(idleRestartInterval);
        idleRestartInterval = null;
        globalThis.ultratechRestartPending = false;
        try { await client.sendMessage(chat, { text: fmt('The bot has been idle for 30 minutes. Restarting now to finish the update...') }); } catch {}
        doRestart();
    }, 15000);
    idleRestartInterval.unref?.();
}
async function sendPostUpdateRestartButtons(client, chat, root, info, prefix = '.') {
    const imagePath = path.join(root, 'UltraCore', 'ultramd.jpg');
    let image = null;
    try { if (fs.existsSync(imagePath)) image = fs.readFileSync(imagePath); } catch {}
    const details = (Array.isArray(info.changes) ? info.changes : []).slice(0, 4);
    const body = fmt('UPDATE SUCCESSFUL\n│ New version *' + (info.version || 'latest') + '* is installed and ready.\n│' + (details.length ? '\n│ ' + details.join('\n│ ') : '\n│ All update files have been installed.') + '\n│\n│ Choose when to restart the bot.');
    const buttons = new ButtonV2(client);
    buttons.setBody(body).setFooter('UltraTech-MD · Update complete');
    if (image) buttons.setThumbnail(image);
    buttons.addButton('🔄 Restart now', `${prefix}restartnow`).addButton('⏳ Restart later', `${prefix}restartlater`);
    return buttons.send(chat, { userJid: client.user?.id || '' });
}
async function editProgress(client, chat, key, stage, percent) { const n = Math.max(0, Math.min(10, Math.round(percent / 10))); const bar = '█'.repeat(n) + '░'.repeat(10-n); const text = fmt('LIVE UPDATE [' + percent + '%]\n│ ' + bar + '\n│ ' + stage + '\n│ Please wait...'); return key?.id ? client.sendMessage(chat, { text, edit: key }) : client.sendMessage(chat, { text }); }
function savePostUpdateNotice(info) { try { fs.writeFileSync(UPDATE_NOTICE_FILE, JSON.stringify(info)); } catch {} }

const doRestart = () => {
    setTimeout(() => {
        process.exit(0);
    }, 1500);
};

function readVersion(file) {
    try { return JSON.parse(fs.readFileSync(file, 'utf8')).version || null; } catch { return null; }
}

function baileysInfo(root) {
    try {
        const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
        const spec = pkg.dependencies?.['@whiskeysockets/baileys'] || '';
        const m = String(spec).match(/github:([^#]+)(?:#(.+))?/);
        if (m) return { repo: m[1], branch: m[2] || 'main', installSpec: '@whiskeysockets/baileys@' + spec };
    } catch {}
    return { repo: 'xhclintohn/Baileys', branch: 'test', installSpec: '@whiskeysockets/baileys@github:xhclintohn/Baileys#test' };
}

async function fetchLatestVersion(repo, branch) {
    const res = await axios.get('https://raw.githubusercontent.com/' + repo + '/' + branch + '/package.json', {
        timeout: 20000,
        headers: { 'User-Agent': 'UltraTech-MD' }
    });
    return res.data?.version || null;
}

function cmpVer(a, b) {
    const pa = String(a).split('-')[0].split('.').map(n => parseInt(n, 10) || 0);
    const pb = String(b).split('-')[0].split('.').map(n => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
    }
    return 0;
}

function gitBlobSha(filePath) {
    try {
        const buf = fs.readFileSync(filePath);
        const header = Buffer.from(`blob ${buf.length}\0`);
        return crypto.createHash('sha1').update(Buffer.concat([header, buf])).digest('hex');
    } catch {
        return null;
    }
}

async function getLocalCommitSha(root, opts) {
    try {
        const saved = fs.readFileSync(path.join(root, COMMIT_TRACK_FILE), 'utf8').trim();
        if (saved) return saved;
    } catch {}
    try {
        const { stdout } = await execAsync('git rev-parse HEAD', opts);
        if (stdout?.trim()) return stdout.trim();
    } catch {}
    return null;
}

function saveLocalCommitSha(root, sha) {
    if (!sha) return;
    try {
        fs.writeFileSync(path.join(root, COMMIT_TRACK_FILE), sha.trim() + '\n', 'utf8');
    } catch {}
}

async function fetchRemoteCommitInfo(repo, branch) {
    const res = await axios.get(`https://api.github.com/repos/${repo}/commits/${branch}`, {
        timeout: 20000,
        headers: {
            'User-Agent': 'UltraTech-MD',
            'Accept': 'application/vnd.github.v3+json'
        }
    });
    return {
        sha: res.data?.sha || null,
        shortSha: res.data?.sha ? res.data.sha.slice(0, 7) : null,
        message: (res.data?.commit?.message || '').split('\n')[0].trim(),
        files: Array.isArray(res.data?.files) ? res.data.files.map(f => f.filename) : []
    };
}

async function detectChangedRepoFiles(root, repo, branch) {
    try {
        const res = await axios.get(`https://api.github.com/repos/${repo}/git/trees/${branch}?recursive=1`, {
            timeout: 25000,
            headers: {
                'User-Agent': 'UltraTech-MD',
                'Accept': 'application/vnd.github.v3+json'
            }
        });
        const tree = Array.isArray(res.data?.tree) ? res.data.tree : [];
        const changed = [];
        for (const item of tree) {
            if (item.type !== 'blob' || !item.path || !item.sha) continue;
            const top = item.path.split('/')[0];
            if (SKIP.has(top)) continue;
            if (item.path.endsWith('.session')) continue;
            if (top === 'database' && item.path.endsWith('.db')) continue;

            const localFile = path.join(root, ...item.path.split('/'));
            if (!fs.existsSync(localFile)) {
                changed.push(item.path);
                continue;
            }
            const localSha = gitBlobSha(localFile);
            if (localSha && localSha !== item.sha) {
                changed.push(item.path);
            }
        }
        return changed;
    } catch {
        return null;
    }
}

async function reinstallBaileys(root, opts, installSpec) {
    await execAsync('npm install --omit=dev --no-audit --no-fund --maxsockets=1 ' + installSpec, { ...opts, timeout: 10 * 60 * 1000 });
}

function dependenciesChanged(oldPackageText, newPackageText) {
    try {
        const normalize = (text) => {
            const pkg = JSON.parse(text || '{}');
            const dependencies = { ...(pkg.dependencies || {}) };
            delete dependencies['@whiskeysockets/baileys'];
            return JSON.stringify({ dependencies, optionalDependencies: pkg.optionalDependencies || {} });
        };
        return normalize(oldPackageText) !== normalize(newPackageText);
    } catch {
        return true;
    }
}

async function installDependenciesPreservingBaileys(root, opts) {
    const baileysDir = path.join(root, 'node_modules', '@whiskeysockets', 'baileys');
    const backupDir = path.join('/tmp', `.ultratech_baileys_backup_${path.basename(root)}`);
    const hadBaileys = fs.existsSync(baileysDir);
    fs.rmSync(backupDir, { recursive: true, force: true });
    if (hadBaileys) fs.cpSync(baileysDir, backupDir, { recursive: true, force: true });
    try {
        await execAsync('npm install --omit=dev --no-audit --no-fund --maxsockets=1', { ...opts, timeout: 10 * 60 * 1000 });
    } finally {
        if (hadBaileys && fs.existsSync(backupDir)) {
            fs.rmSync(baileysDir, { recursive: true, force: true });
            fs.mkdirSync(path.dirname(baileysDir), { recursive: true });
            fs.cpSync(backupDir, baileysDir, { recursive: true, force: true });
        }
        fs.rmSync(backupDir, { recursive: true, force: true });
    }
}

async function performHerokuUpdate(client, m, apiKey, appName) {
    await sendInteractive(client, m, fmt('Heroku — triggering rebuild on ' + appName + '...'));
    await axios.post('https://api.heroku.com/apps/' + appName + '/builds',
        { source_blob: { url: 'https://github.com/' + REPO + '/tarball/main' } },
        { headers: { Authorization: 'Bearer ' + apiKey, Accept: 'application/vnd.heroku+json; version=3', 'Content-Type': 'application/json' }, timeout: 60000 });
    client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
    return sendInteractive(client, m, fmt('Rebuild triggered for ' + appName + '.\n│ Bot restarts after build completes.'));
}

async function performZipUpdate(client, m, opts, root, remoteSha = null, progress = null) {
    let AdmZip;
    try { AdmZip = (await import('adm-zip')).default; } catch { throw new Error('adm-zip missing. Run npm install.'); }
    await progress?.('Downloading from GitHub', 20);

    let oldPkg = '';
    try { oldPkg = fs.readFileSync(path.join(root, 'package.json'), 'utf8'); } catch {}

    const zipPath = path.join(root, '.ultratech_update.zip');
    const exRoot  = path.join(root, '.ultratech_update');
    const res = await axios.get('https://github.com/' + REPO + '/archive/refs/heads/main.zip', {
        responseType: 'arraybuffer', timeout: 120000, maxContentLength: Infinity, maxBodyLength: Infinity,
        headers: { 'User-Agent': 'UltraTech-MD' }
    });
    fs.writeFileSync(zipPath, Buffer.from(res.data));
    await progress?.('Download complete — extracting files', 45);
    fs.rmSync(exRoot, { recursive: true, force: true });
    new AdmZip(zipPath).extractAllTo(exRoot, true);
    await progress?.('Checking update package', 60);
    const repoName = REPO.split('/').pop();
    let srcDir = path.join(exRoot, repoName + '-main');
    if (!fs.existsSync(srcDir)) {
        const dirs = fs.readdirSync(exRoot).map(d => path.join(exRoot, d)).filter(p => fs.statSync(p).isDirectory());
        if (dirs.length) srcDir = dirs[0];
    }

    let newPkg = '';
    try { newPkg = fs.readFileSync(path.join(srcDir, 'package.json'), 'utf8'); } catch {}

    if (!fs.existsSync(path.join(srcDir, 'package.json')) || !fs.existsSync(path.join(srcDir, 'index.js'))) {
        throw new Error('Downloaded release is incomplete: package.json or index.js is missing. Nothing was applied.');
    }

    try {
        await progress?.('Installing updated files', 75);
        fs.cpSync(srcDir, root, {
            recursive: true, force: true,
            filter: (src) => {
                const rel = path.relative(srcDir, src);
                if (!rel) return true;
                const normalizedRel = rel.split(path.sep).join('/');
                if (normalizedRel === 'env/.env' || normalizedRel.startsWith('env/user-settings/')) return false;
                // Keep the selected language on disk; migrate the accidental Arabic default once below.
                if (normalizedRel === 'database/language.json') return false;
                const top = rel.split(path.sep)[0];
                if (SKIP.has(top)) return false;
                if (rel.endsWith('.session')) return false;
                if (top === 'database' && rel.endsWith('.db')) return false;
                return true;
            }
        });

        // One-time language migration: the repository previously shipped Arabic as its default.
        // Preserve an explicitly selected language, but change the accidental default to English.
        const languageFile = path.join(root, 'database', 'language.json');
        const languageMarker = path.join(root, '.ultratech_language_initialized');
        if (!fs.existsSync(languageMarker)) {
            let savedLanguage = '';
            try { savedLanguage = JSON.parse(fs.readFileSync(languageFile, 'utf8')).lang || ''; } catch {}
            if (!savedLanguage || savedLanguage === 'ar') {
                fs.mkdirSync(path.dirname(languageFile), { recursive: true });
                fs.writeFileSync(languageFile, JSON.stringify({ lang: 'en' }, null, 2) + '\n', 'utf8');
            }
            try { fs.writeFileSync(languageMarker, new Date().toISOString(), 'utf8'); } catch {}
        }

        // Explicitly restore required branded images after the recursive update copy.
        // This protects menu/startup artwork on hosts where recursive copy filtering
        // or an incomplete local checkout leaves these assets out of place.
        for (const asset of ['UltraCore/ultramd.jpg', 'UltraCore/ultratech.jpg']) {
            const sourceAsset = path.join(srcDir, ...asset.split('/'));
            const targetAsset = path.join(root, ...asset.split('/'));
            if (fs.existsSync(sourceAsset)) {
                fs.mkdirSync(path.dirname(targetAsset), { recursive: true });
                fs.copyFileSync(sourceAsset, targetAsset);
            } else if (!fs.existsSync(targetAsset)) {
                throw new Error('Update package is missing required image: ' + asset);
            }
        }

        if (dependenciesChanged(oldPkg, newPkg)) {
            await progress?.('Installing dependencies', 88);
            await installDependenciesPreservingBaileys(root, opts);
        }
    } finally {
        fs.rmSync(zipPath, { force: true });
        fs.rmSync(exRoot, { recursive: true, force: true });
    }

    if (remoteSha) saveLocalCommitSha(root, remoteSha);
    return { depNote: dependenciesChanged(oldPkg, newPkg) ? 'dependencies updated' : 'deps unchanged' };
}

export default {
    name: 'update',
    aliases: ['botupdate', 'selfupdate', 'checkupdate', 'upd', 'updatenow', 'updatelater', 'restartnow', 'restartlater'],
    description: 'Update UltraTech-MD and Baileys — checks versions, commits, and changed files (.update check / .update force / .update baileys)',
    run: async (context) => {
        await publicUpdateGuard(context, async () => {
            const { client, m, args, prefix = '.' } = context;
            const root = process.cwd();
            const opts = { cwd: root, timeout: 300000, maxBuffer: 1024 * 1024 * 20 };
            const invoked = String(context.command || '').toLowerCase();
            const sub = (args?.[0] || (invoked === 'updatenow' ? 'now' : invoked === 'updatelater' ? 'later' : invoked)).toLowerCase();
            const mode = sub === 'check' ? 'check' : sub === 'force' ? 'force' : sub === 'baileys' ? 'baileys' : ['now', 'updatenow'].includes(sub) ? 'now' : ['later', 'updatelater'].includes(sub) ? 'later' : sub === 'restartnow' ? 'restartnow' : sub === 'restartlater' ? 'restartlater' : 'update';
            if (mode === 'restartnow') {
                if (idleRestartInterval) clearInterval(idleRestartInterval);
                idleRestartInterval = null;
                globalThis.ultratechRestartPending = false;
                await sendInteractive(client, m, fmt('Restarting UltraTech-MD now...'));
                doRestart();
                return;
            }
            if (mode === 'restartlater') {
                scheduleIdleRestart(client, m.chat);
                return sendInteractive(client, m, fmt('Restart postponed. I will automatically restart after 30 minutes without incoming activity, so the update can finish safely.'));
            }
            client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});
            if (mode === 'later') return sendInteractive(client, m, fmt('Update cancelled. No files were changed.'));
            try {
                const bInfo = baileysInfo(root);
                const botLocal = readVersion(path.join(root, 'package.json'));
                const bailsLocal = readVersion(path.join(root, 'node_modules', '@whiskeysockets', 'baileys', 'package.json'));
                const localCommit = await getLocalCommitSha(root, opts);

                let botLatest = null;
                let bailsLatest = null;
                let remoteCommit = null;
                let changedFiles = null;
                let checkFailed = false;

                try { botLatest = await fetchLatestVersion(REPO, 'main'); } catch { checkFailed = true; }
                try { bailsLatest = await fetchLatestVersion(bInfo.repo, bInfo.branch); } catch { checkFailed = true; }
                try { remoteCommit = await fetchRemoteCommitInfo(REPO, 'main'); } catch {}
                try { changedFiles = await detectChangedRepoFiles(root, REPO, 'main'); } catch {}

                // Repair deployments that have the latest code but are missing required artwork.
                const REQUIRED_BRAND_ASSETS = ['UltraCore/ultramd.jpg', 'UltraCore/ultratech.jpg'];
                const missingBrandAssets = REQUIRED_BRAND_ASSETS.filter(asset =>
                    !fs.existsSync(path.join(root, ...asset.split('/')))
                );
                const versionOutdated = !botLocal || (botLatest ? cmpVer(botLatest, botLocal) > 0 : false);
                const commitOutdated = !!(remoteCommit?.sha && localCommit && remoteCommit.sha !== localCommit);
                const filesOutdated = Array.isArray(changedFiles) && changedFiles.length > 0;
                const assetsOutdated = missingBrandAssets.length > 0;
                const botOutdated = versionOutdated || commitOutdated || filesOutdated || assetsOutdated;
                const bailsOutdated = !bailsLocal || (bailsLatest ? cmpVer(bailsLatest, bailsLocal) > 0 : false);

                const commitTag = remoteCommit?.shortSha
                    ? ` [${localCommit ? localCommit.slice(0, 7) : 'local'} → ${remoteCommit.shortSha}]`
                    : '';
                const filesSummary = filesOutdated
                    ? `\n│ Changed files (${changedFiles.length}): ${changedFiles.slice(0, 5).join(', ')}${changedFiles.length > 5 ? ` +${changedFiles.length - 5} more` : ''}`
                    : assetsOutdated ? `\n│ Missing artwork: ${missingBrandAssets.join(', ')}` : '';
                const commitMsgLine = (commitOutdated || filesOutdated) && remoteCommit?.message
                    ? `\n│ Latest commit: ${remoteCommit.message}`
                    : '';

                if (mode === 'update' && botOutdated) { const changes = (remoteCommit?.message ? ['• ' + remoteCommit.message] : []).concat((remoteCommit?.files || []).slice(0, 6).map(x => '• Changed: ' + x)); const preview = changes.length ? changes.join('\n│ ') : '• Bug fixes and improvements'; const prompt = fmt('A new update is available.\n│ Current: ' + (botLocal || 'unknown') + ' → Latest: ' + (botLatest || 'main') + '\n│\n│ WHAT\'S NEW\n│ ' + preview + '\n│\n│ Update now or later?'); return sendUpdateButtons(client, m.chat, prompt, prefix); }
                const statusLines = [
                    'UltraTech-MD: ' + (botLocal || 'unknown') + ' → ' + (botLatest || 'unknown') + commitTag + (botOutdated ? ' ⬆️' : ' ✅'),
                    'Baileys: ' + (bailsLocal || 'not installed') + ' → ' + (bailsLatest || 'unknown') + (bailsOutdated ? ' ⬆️' : ' ✅')
                ];

                if (mode === 'check') {
                    client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
                    let notesPart = '';
                    try {
                        const rel = await checkForUpdate();
                        if (rel.notes) notesPart = '\n│ \n│ What\'s new in ' + rel.latest + ':\n│ ' + rel.notes.slice(0, 1000).replace(/\n/g, '\n│ ');
                    } catch {}
                    const verdict = botOutdated
                        ? 'Bot update available — run .update to apply it.'
                        : bailsOutdated
                            ? 'The bot is current. Baileys is not changed by the public updater.'
                            : 'Everything is up to date.';
                    return sendInteractive(client, m, fmt(statusLines.join('\n│ ') + commitMsgLine + filesSummary + notesPart + '\n│ ' + verdict));
                }

                if (checkFailed && !remoteCommit && !changedFiles && mode !== 'force' && mode !== 'baileys') {
                    client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
                    return sendInteractive(client, m, fmt(statusLines.join('\n│ ') + '\n│ Could not reach GitHub to check updates.\n│ Nothing was changed. Try again, or use .update force.'));
                }

                if (mode === 'update' && !botOutdated) {
                    if (remoteCommit?.sha && !localCommit) saveLocalCommitSha(root, remoteCommit.sha);
                    client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
                    return sendInteractive(client, m, fmt(statusLines.join('\n│ ') + '\n│ Bot is already up to date — no bot files were changed.'));
                }

                const progressMsg = await client.sendMessage(m.chat, { text: fmt('Preparing update...') });
                const progress = (stage, percent) => editProgress(client, m.chat, progressMsg?.key, stage, percent);
                await progress('Starting update', 5);

                const isHeroku = !!(runtimeEnv.DYNO || runtimeEnv.HEROKU);
                if (isHeroku) {
                    const apiKey = getHerokuApiKey();
                    const appName = herokuAppName;
                    if (!apiKey || !appName) {
                        client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
                        return sendInteractive(client, m, fmt('Set HEROKU_API_KEY and HEROKU_APP_NAME first.'));
                    }
                    return await performHerokuUpdate(client, m, apiKey, appName);
                }

                const notes = [];
                if (botOutdated || mode === 'force') {
                    const r = await performZipUpdate(client, m, opts, root, remoteCommit?.sha || null, progress);
                    notes.push('UltraTech-MD files updated from GitHub (' + r.depNote + ')');
                }

                if (mode === 'baileys') {
                    await sendInteractive(client, m, fmt('Updating Baileys (' + (bailsLocal || 'none') + ' → ' + (bailsLatest || 'latest') + ')...'));
                    await reinstallBaileys(root, opts, bInfo.installSpec);
                    const bailsAfter = readVersion(path.join(root, 'node_modules', '@whiskeysockets', 'baileys', 'package.json'));
                    notes.push('Baileys updated: ' + (bailsLocal || 'none') + ' → ' + (bailsAfter || 'unknown'));
                }

                // Clear leftover update/build/cache dirs now that the new files are
                // in place, so they don't carry over (old zip extraction scratch,
                // npm/compile-run caches, temp downloads, etc.) - same cleanup used
                // after npm install and on every boot, see libraries/cacheDirs.js.
                try { wipeCacheDirs(root); } catch {}

                await progress('Update successful — waiting for your restart choice', 100);
                const postUpdateInfo = { version: readVersion(path.join(root, 'package.json')), changes: notes, commit: remoteCommit?.message || 'Latest repository changes', at: new Date().toISOString() };
                savePostUpdateNotice(postUpdateInfo);
                await sendPostUpdateRestartButtons(client, m.chat, root, postUpdateInfo, prefix);
            } catch (e) {
                client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
                return sendInteractive(client, m, fmt('Update failed: ' + String(e?.response?.data?.message || e?.message || e).split('\n')[0]));
            }
        });
    }
};
