import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const TMP_DIRS = ['tmp', 'temp'];
const BUILD_CACHE_DIRS = ['.cache', path.join('node_modules', '.cache')];
const BOOT_STALE_AGE_MS = 24 * 60 * 60 * 1000;
const PERIODIC_STALE_AGE_MS = 3 * 60 * 60 * 1000;
const BUILD_CACHE_INTERVAL_MS = 3 * 60 * 60 * 1000;
const TMP_INTERVAL_MS = 30 * 60 * 1000;
const MEM_CHECK_MS = 5 * 60 * 1000;

const MAX_GROUP_CACHE = 150;
const TRIM_GROUP_CACHE = 75;
const MAX_PRESENCE_MAP = 300;
const TRIM_PRESENCE_MAP = 150;

let cleanupRunning = false;

async function removeContents(dirPath, { maxAgeMs = 0, recursive = true } = {}) {
    let removedFiles = 0;
    let freedBytes = 0;
    let entries;
    try { entries = await fs.promises.readdir(dirPath, { withFileTypes: true }); }
    catch { return { removedFiles, freedBytes }; }

    const now = Date.now();
    for (const entry of entries) {
        if (entry.name === '.gitkeep') continue;
        const fullPath = path.join(dirPath, entry.name);
        try {
            const stat = await fs.promises.lstat(fullPath);
            // Never follow symlinks: remove the link itself only.
            if (stat.isSymbolicLink()) {
                if (!maxAgeMs || now - stat.mtimeMs >= maxAgeMs) {
                    await fs.promises.unlink(fullPath);
                    removedFiles++;
                }
                continue;
            }
            if (stat.isDirectory()) {
                if (!recursive) continue;
                const nested = await removeContents(fullPath, { maxAgeMs, recursive });
                removedFiles += nested.removedFiles;
                freedBytes += nested.freedBytes;
                // Remove empty directories only; keep the expected cache/temp root.
                try {
                    if ((await fs.promises.readdir(fullPath)).length === 0) await fs.promises.rmdir(fullPath);
                } catch {}
                continue;
            }
            if (maxAgeMs && now - stat.mtimeMs < maxAgeMs) continue;
            await fs.promises.unlink(fullPath);
            removedFiles++;
            freedBytes += stat.size;
        } catch {}
    }
    return { removedFiles, freedBytes };
}

async function cleanTemporaryFiles({ boot = false } = {}) {
    let removedFiles = 0;
    let freedBytes = 0;
    const maxAgeMs = boot ? BOOT_STALE_AGE_MS : PERIODIC_STALE_AGE_MS;

    for (const name of TMP_DIRS) {
        const dir = path.join(ROOT, name);
        try { await fs.promises.mkdir(dir, { recursive: true }); } catch {}
        const result = await removeContents(dir, { maxAgeMs, recursive: true });
        removedFiles += result.removedFiles;
        freedBytes += result.freedBytes;
    }

    // Remove only old, clearly temporary files in the project root.
    try {
        const entries = await fs.promises.readdir(ROOT, { withFileTypes: true });
        const safeExtensions = new Set(['.tmp', '.temp', '.bak', '.old']);
        for (const entry of entries) {
            if (!entry.isFile() || entry.name === '.env' || entry.name === 'package-lock.json') continue;
            if (!safeExtensions.has(path.extname(entry.name).toLowerCase())) continue;
            const fullPath = path.join(ROOT, entry.name);
            try {
                const stat = await fs.promises.stat(fullPath);
                if (Date.now() - stat.mtimeMs < maxAgeMs) continue;
                await fs.promises.unlink(fullPath);
                removedFiles++;
                freedBytes += stat.size;
            } catch {}
        }
    } catch {}
    return { removedFiles, freedBytes };
}

async function cleanBuildCaches() {
    let removedFiles = 0;
    let freedBytes = 0;
    for (const name of BUILD_CACHE_DIRS) {
        const dir = path.join(ROOT, name);
        // Cache roots are explicitly allow-listed; no build output, dependencies,
        // sessions, credentials, or application data are touched.
        const result = await removeContents(dir, { maxAgeMs: 0, recursive: true });
        removedFiles += result.removedFiles;
        freedBytes += result.freedBytes;
    }
    return { removedFiles, freedBytes };
}

function cleanMemory() {
    try {
        const cache = global._ultratechGroupMetaCache;
        if (cache instanceof Map && cache.size > MAX_GROUP_CACHE) {
            const entries = [...cache.entries()].sort((a, b) => (a[1].time || 0) - (b[1].time || 0));
            cache.clear();
            entries.slice(-TRIM_GROUP_CACHE).forEach(([k, v]) => cache.set(k, v));
        }
    } catch {}

    try {
        const presence = global._ultratechPresenceMap;
        if (presence instanceof Map && presence.size > MAX_PRESENCE_MAP) {
            const entries = [...presence.entries()].sort((a, b) => (a[1].timestamp || 0) - (b[1].timestamp || 0));
            presence.clear();
            entries.slice(-TRIM_PRESENCE_MAP).forEach(([k, v]) => presence.set(k, v));
        }
    } catch {}

    try {
        if (global._statusSeen instanceof Set && global._statusSeen.size > 200) {
            global._statusSeen.clear();
        }
    } catch {}
    // Avoid forcing GC on the message-handling path; let Node manage memory naturally.
}

function startCleanupScheduler() {
    if (global._ultratechCleanupStarted) return;
    global._ultratechCleanupStarted = true;

    // Schedule filesystem work off the startup/message path so it cannot delay
    // WhatsApp connection setup or incoming message handling.
    setImmediate(async () => {
        if (cleanupRunning) return;
        cleanupRunning = true;
        try {
            await cleanTemporaryFiles({ boot: true });
            await cleanBuildCaches();
        } catch (error) {
            console.warn('[Cleanup] Startup cleanup skipped:', error?.message || error);
        } finally {
            cleanupRunning = false;
        }
    });

    const tempTimer = setInterval(() => {
        if (cleanupRunning) return;
        cleanupRunning = true;
        cleanTemporaryFiles().catch(() => {}).finally(() => { cleanupRunning = false; });
    }, TMP_INTERVAL_MS);
    tempTimer.unref?.();

    const cacheTimer = setInterval(() => {
        if (cleanupRunning) return;
        cleanupRunning = true;
        cleanBuildCaches().catch(() => {}).finally(() => { cleanupRunning = false; });
    }, BUILD_CACHE_INTERVAL_MS);
    cacheTimer.unref?.();

    const memoryTimer = setInterval(cleanMemory, MEM_CHECK_MS);
    memoryTimer.unref?.();
}

export { cleanTemporaryFiles, cleanBuildCaches, cleanMemory, startCleanupScheduler };

startCleanupScheduler();
