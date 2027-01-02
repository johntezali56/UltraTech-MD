#!/usr/bin/env node
// Runs automatically as the npm "postinstall" hook, which npm only fires
// after `npm install`/`npm ci` has finished successfully - so this never
// runs on a failed/partial install.
//
// Purpose: Katabump (and similar low-quota hosts) charge disk usage against
// a small storage cap, and a Node project's npm cache + node_modules cruft
// (docs, test fixtures, source maps, tarballs) can eat a big chunk of that
// for no runtime benefit. This trims it back down right after install.
//
// Safe-by-default: every step is wrapped so one failure never stops the
// rest, and nothing that the bot could need at runtime is touched - only
// the global npm cache and non-code clutter inside node_modules.

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { wipeCacheDirs } from '../UltraCore/libraries/cacheDirs.js';

const root = process.cwd();
const nodeModules = path.join(root, 'node_modules');

function run(label, fn) {
    try {
        fn();
        console.log(`✔ ${label}`);
    } catch (e) {
        console.log(`⚠ ${label} skipped (${e.message.split('\n')[0]})`);
    }
}

function rmIfExists(p) {
    if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
}

// 1. Clear npm's own cache (the big one - tarballs/metadata under ~/.npm).
run('npm cache cleaned', () => {
    execSync('npm cache clean --force', { stdio: 'ignore' });
});

// 2. Drop npm/yarn debug logs and leftover lockfile backups in the project root.
run('npm debug logs removed', () => {
    for (const f of fs.readdirSync(root)) {
        if (/^(npm|yarn)-(debug|error)\.log/i.test(f)) rmIfExists(path.join(root, f));
    }
});

// 3. Drop node_modules/.cache (used by some build tools, never needed at runtime).
run('node_modules/.cache removed', () => {
    rmIfExists(path.join(nodeModules, '.cache'));
});

// 4. Strip non-code clutter out of every installed package: docs, test
// fixtures, CI config, source maps. None of this is required to run the bot.
if (fs.existsSync(nodeModules)) {
    const DIR_NAMES = new Set(['test', 'tests', '__tests__', 'docs', 'doc', 'example', 'examples', '.github', 'coverage', '.nyc_output']);
    const FILE_PATTERNS = [/\.md$/i, /\.markdown$/i, /^license(\.|$)/i, /^licence(\.|$)/i, /\.map$/i, /^\.npmignore$/i, /^\.editorconfig$/i, /^\.travis\.yml$/i];

    let removedDirs = 0, removedFiles = 0, freedApprox = 0;

    function sizeOf(p) {
        try { return fs.statSync(p).size; } catch { return 0; }
    }

    function walk(dir, depth) {
        let entries;
        try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
        for (const entry of entries) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                if (DIR_NAMES.has(entry.name.toLowerCase())) {
                    removedDirs++;
                    rmIfExists(full);
                    continue;
                }
                // Don't descend forever into deeply nested unrelated trees - package
                // contents are shallow enough that a depth cap keeps this fast.
                if (depth < 6) walk(full, depth + 1);
            } else if (entry.isFile()) {
                if (FILE_PATTERNS.some(re => re.test(entry.name))) {
                    freedApprox += sizeOf(full);
                    rmIfExists(full);
                    removedFiles++;
                }
            }
        }
    }

    run(`node_modules clutter stripped (${removedDirs} dirs, ${removedFiles} files, ~${(freedApprox / 1024).toFixed(0)} KB)`, () => {
        walk(nodeModules, 0);
    });
}

// 5. Empty the project's own leftover cache/build/temp dirs too (temp, tmp,
// .tmp, .cache, .npm, .npm-global, .compile-run2, .ultratech_update,
// downloads, trash) - these live at the project root, not inside
// node_modules, and build up across installs/updates/reboots.
run('project cache/build dirs emptied', () => {
    const { filesDeleted, bytesFreed } = wipeCacheDirs(root);
    console.log(`  (${filesDeleted} items removed, ~${(bytesFreed / 1024 / 1024).toFixed(1)} MB)`);
});

console.log('Post-install cleanup done.');
