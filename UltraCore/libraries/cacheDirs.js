// Shared list of cache/build/temp directories that accumulate disk usage over
// time and are always safe to empty - nothing inside them is required for the
// bot to keep running; everything here gets recreated on demand the next time
// it's needed. Used by:
//   - scripts/clean-after-install.js (after `npm install` finishes)
//   - bootstrap.js (every time the process starts/restarts - i.e. on reboot)
//   - UltraCore/features/owner/update.js (right after a successful self-update)
//   - UltraCore/libraries/serverCleaner.js (the manual .cleanserver command)
// Kept as plain fs/path with no other imports so it's safe to use before
// config/env is loaded (e.g. from the postinstall script or bootstrap.js).
import fs from 'fs';
import path from 'path';

export const CACHE_DIR_NAMES = [
    'temp', 'tmp', '.tmp', '.cache',
    '.npm', '.npm-global',   // npm's own cache / global-prefix dirs on panels like Katabump
    '.compile-run2',         // cache used by the `compile-run` package (code-execution feature)
    '.ultratech_update',     // leftover self-update extraction scratch dir
    'downloads', 'trash'
];

// Directories whose container itself should be removed (not just emptied)
// after cleaning, because the bot recreates them fresh when needed.
const REMOVE_DIR_ITSELF = new Set(['.ultratech_update']);

function dirSize(p) {
    let total = 0;
    try {
        for (const e of fs.readdirSync(p, { withFileTypes: true })) {
            const full = path.join(p, e.name);
            total += e.isDirectory() ? dirSize(full) : fs.statSync(full).size;
        }
    } catch {}
    return total;
}

export function wipeCacheDirs(root) {
    let filesDeleted = 0;
    let bytesFreed = 0;
    for (const name of CACHE_DIR_NAMES) {
        const dirPath = path.join(root, name);
        try {
            if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) continue;
            for (const entry of fs.readdirSync(dirPath)) {
                if (entry === '.gitkeep') continue;
                const full = path.join(dirPath, entry);
                try {
                    const stat = fs.statSync(full);
                    bytesFreed += stat.isDirectory() ? dirSize(full) : stat.size;
                    fs.rmSync(full, { recursive: true, force: true });
                    filesDeleted++;
                } catch {}
            }
            if (REMOVE_DIR_ITSELF.has(name)) fs.rmSync(dirPath, { recursive: true, force: true });
        } catch {}
    }
    return { filesDeleted, bytesFreed };
}
