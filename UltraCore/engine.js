import './configuration/loadEnvironment.js';
import './baileys-patch.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

{
  const _ebPath = path.join(__dirname, 'node_modules/@whiskeysockets/baileys/lib/Utils/event-buffer.js');
  const _usPath = path.join(__dirname, 'node_modules/@whiskeysockets/baileys/lib/Socket/usync.js');
  let _needsRestart = false;

  if (fs.existsSync(_ebPath)) {
    let _src = fs.readFileSync(_ebPath, 'utf8');
    const _broken = "const stringifyMessageKey = (key) => `${key.remoteJid},${key.id},${key.fromMe ? '1' : '0'}`;";
    const _fixed  = "const stringifyMessageKey = (key) => key ? `${key.remoteJid},${key.id},${key.fromMe ? '1' : '0'}` : `null,${Date.now()}-${Math.random().toString(36).slice(2)},0`;";
    if (_src.includes(_broken)) {
      fs.writeFileSync(_ebPath, _src.replace(_broken, _fixed));
      console.log('[AutoPatch] ✅ event-buffer.js patched — restarting to apply...');
      _needsRestart = true;
    }
  }

  if (fs.existsSync(_usPath)) {
    let _src2 = fs.readFileSync(_usPath, 'utf8');
    const _o = 'const result = await query(iq);';
    const _n = 'const result = await query(iq, 8000); /* __USYNC_TIMEOUT_PATCH__ */';
    const _oldSlow = 'const result = await query(iq, 120000); /* __USYNC_TIMEOUT_PATCH__ */';
    if (_src2.includes(_o)) {
      fs.writeFileSync(_usPath, _src2.replace(_o, _n));
      _needsRestart = true;
    } else if (_src2.includes(_oldSlow)) {
      fs.writeFileSync(_usPath, _src2.replace(_oldSlow, _n));
      _needsRestart = true;
    }
  }

  if (_needsRestart) {
    const { spawn: _sp } = await import('child_process');
    _sp(process.execPath, process.argv.slice(1), { stdio: 'inherit', detached: false });
    process.exit(0);
  }
}

const _SUPPRESS_LOG_PREFIXES = [
    'Closing session',
    'Closing open session in favor of incoming prekey bundle',
    'Failed to decrypt message with any known session',
    'Session error:',
    'Bad MAC',
    '[LID] ',
    'Decrypted message with closed session',
    'Warning: [Canvacord]',
    'ExperimentalWarning:',
];
process.removeAllListeners('warning');
process.on('warning', (w) => {
    if (String(w?.message || '').includes('Canvacord') || w?.name === 'ExperimentalWarning') return;
});
const _matchesSuppress = (s) => _SUPPRESS_LOG_PREFIXES.some(p => s.startsWith(p));

const _nativeLog = console.log;
console.log = (...a) => {
    if (typeof a[0] === 'string' && _matchesSuppress(a[0])) return;
    _nativeLog(...a);
};
const _nativeWarn = console.warn;
console.warn = (...a) => {
    if (typeof a[0] === 'string' && _matchesSuppress(a[0])) return;
    _nativeWarn(...a);
};
const _nativeError = console.error;
console.error = (...a) => {
    if (typeof a[0] === 'string' && _matchesSuppress(a[0])) return;
    _nativeError(...a);
};

const _origWrite = process.stdout.write.bind(process.stdout);
process.stdout.write = function(chunk, encoding, callback) {
    if (typeof chunk === 'string' && _SUPPRESS_LOG_PREFIXES.some(p => chunk.startsWith(p) || chunk.includes('\n' + p))) {
        if (typeof encoding === 'function') encoding();
        else if (typeof callback === 'function') callback();
        return true;
    }
    return _origWrite(chunk, encoding, callback);
};

import ultratechConnect, { useMultiFileAuthState, useSqliteAuthState, DisconnectReason, downloadContentFromMessage, jidDecode, proto, getContentType, makeCacheableSignalKeyStore, Browsers, generateWAMessageContent, generateWAMessageFromContent, jidNormalizedUser, S_WHATSAPP_NET, ALL_WA_PATCH_NAMES, fetchLatestWaWebVersion } from '@whiskeysockets/baileys';
import { makeStore } from './libraries/MakeStore.js';
import crmstore from './libraries/crmstore.js';
global.crmstore = crmstore;

import pino from 'pino';
import { Boom } from '@hapi/boom';
import FileType from 'file-type';
import { exec, spawn, execSync } from 'child_process';
import axios from 'axios';
import chalk from 'chalk';
import express from 'express';
import PhoneNumber from 'awesome-phonenumber';
import { imageToWebp, videoToWebp, writeExifImg, writeExifVid } from './libraries/exif.js';
import { isUrl, generateMessageTag, getBuffer, getSizeMedia, fetchJson, sleep } from './libraries/botFunctions.js';
import authenticationn from './verifier/auth.js';
import { smsg } from './handlers/smsg.js';
import { rememberPoll } from './libraries/pollSecrets.js';
import { recordChannelPost, pickMediaFields } from './libraries/groupStatusStore.js';
import { notifyOwnerOfUpdate, maybeSendTestUpdateAlert } from './libraries/updateChecker.js';
import { recordAntighostActivity } from './libraries/antighostStore.js';
import { startAntighostSweeper } from './libraries/antighost.js';
import { getBannedUsers, banUser, mapLidToPhone, getPhoneFromLid } from './database/config.js';
import { restoreFromGist, startBackupInterval } from './libraries/dbBackup.js';
import { getCachedSettings, getCachedSettingsSync, invalidateSettings } from './libraries/settingsCache.js';
import { botname, config } from './configuration/settings.js';
import { translateOutgoingContent } from './libraries/language.js';
import { DateTime } from 'luxon';
import { commands, totalCommands, commandsReady } from './handlers/commandHandler.js';
import groupEvents from './handlers/eventHandler.js';
import connectionHandler from './handlers/connectionHandler.js';
import ultratech from './runtime/ultratech.js';
import antibot from './runtime-features/antibot.js';
import './runtime-features/cleanup.js';
import './libraries/serverCleaner.js';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

process.env.FFMPEG_PATH = ffmpegInstaller.path;

const app = express();
const port = config.port;
global.MESSAGE_CACHE_LIMIT = 50000;
const store = makeStore();

const sessionName = path.join(__dirname, '..', 'Session');

function validateImageAssets() {
  for (const filename of ['ultramd.jpg', 'ultratech.jpg']) {
    const imagePath = path.join(__dirname, filename);
    try {
      const fd = fs.openSync(imagePath, 'r');
      const header = Buffer.alloc(3);
      fs.readSync(fd, header, 0, 3, 0);
      fs.closeSync(fd);
      if (header[0] !== 0xff || header[1] !== 0xd8 || header[2] !== 0xff) {
        startupWarn(`Image asset ${filename} exists but does not have a valid JPEG header; optional image use will fall back.`);
      }
    } catch (error) {
      startupWarn(`Optional image asset ${filename} is unavailable (${error.message}); text-only/fallback presentation will be used.`);
    }
  }
}

if (!fs.existsSync(sessionName)) fs.mkdirSync(sessionName, { recursive: true, mode: 0o700 });
const botLockPath = path.join(sessionName, '.bot.lock');
function acquireBotLock() {
  try {
    fs.writeFileSync(botLockPath, String(process.pid), { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    let pid = 0;
    try { pid = Number.parseInt(fs.readFileSync(botLockPath, 'utf8').trim(), 10); } catch {}
    let running = false;
    if (pid > 0 && pid !== process.pid) {
      try { process.kill(pid, 0); running = true; } catch (e) { running = e.code === 'EPERM'; }
    }
    if (running) {
      console.error('[UltraTech-MD] Another engine.js process is already running.');
      process.exit(1);
    }
    try { fs.unlinkSync(botLockPath); } catch {}
    fs.writeFileSync(botLockPath, String(process.pid), { flag: 'wx', mode: 0o600 });
  }
}
acquireBotLock();
const releaseBotLock = () => { try { if (fs.readFileSync(botLockPath, 'utf8').trim() === String(process.pid)) fs.unlinkSync(botLockPath); } catch {} };
process.once('exit', releaseBotLock);

console.clear();

function printStartupBanner() {}
function startupInfo() {}
function startupSuccess() {}
function startupWarn(message) { console.log(chalk.yellow('[WARN] ') + chalk.yellow(message)); }
function startupError(message) { console.log(chalk.red('[ERROR] ') + chalk.red(message)); }

const CHANNEL_JID = '120363425667150709@newsletter';
const CHANNEL_EMOJIS = ['❤️', '🫪', '👍🏻', '🤩', '⚡', '🗿', '😮'];
const DEV_NUMBER = config.ownerNumber;

let currentSock = null;

const lidPhoneCache = new Map();
const phoneLidCache = new Map();
const lidMissCache = new Map();
const LID_MISS_TTL_MS = 60 * 1000;

const MAX_LID_CACHE = 20000;

function _capMap(map, max) {
    if (map.size > max) {
        const firstKey = map.keys().next().value;
        map.delete(firstKey);
    }
}

function cacheLidPhone(lidNum, phoneNum) {
    if (!lidNum || !phoneNum || lidNum === phoneNum) return;
    if (lidPhoneCache.get(lidNum) === phoneNum) return;
    lidPhoneCache.set(lidNum, phoneNum);
    phoneLidCache.set(phoneNum, lidNum);
    _capMap(lidPhoneCache, MAX_LID_CACHE);
    _capMap(phoneLidCache, MAX_LID_CACHE);
    mapLidToPhone(lidNum, phoneNum).catch(() => {});
}

function resolvePhoneFromLid(jid) {
    if (!jid) return null;
    const lidNum = String(jid).split('@')[0].split(':')[0].replace(/\D/g, '');
    if (!lidNum) return null;
    const cached = lidPhoneCache.get(lidNum);
    if (cached) return cached;
    const missAt = lidMissCache.get(lidNum);
    if (missAt && (Date.now() - missAt) < LID_MISS_TTL_MS) return null;
    if (missAt) lidMissCache.delete(lidNum);
    try {
        const sessionDirs = [
            path.join(__dirname, '..', 'Session'),
            path.join(process.cwd(), 'Session'),
            path.join(__dirname, '..', 'session')
        ];
        for (const sessionDir of sessionDirs) {
            if (!fs.existsSync(sessionDir)) continue;
            const revFile = path.join(sessionDir, `lid-mapping-${lidNum}_reverse.json`);
            if (fs.existsSync(revFile)) {
                try {
                    const val = JSON.parse(fs.readFileSync(revFile, 'utf8'));
                    const n = String(val).split('@')[0].split(':')[0].replace(/\D/g, '');
                    if (n && n.length >= 7 && n.length <= 15 && n !== lidNum) {
                        cacheLidPhone(lidNum, n);
                        return n;
                    }
                } catch {}
            }
            try {
                for (const f of fs.readdirSync(sessionDir)) {
                    if (!f.startsWith('lid-mapping-') || !f.endsWith('.json') || f.includes('_reverse')) continue;
                    const pnCandidate = f.replace('lid-mapping-', '').replace('.json', '');
                    if (!/^\d{7,15}$/.test(pnCandidate)) continue;
                    try {
                        const val = JSON.parse(fs.readFileSync(path.join(sessionDir, f), 'utf8'));
                        const lidVal = String(val).split('@')[0].split(':')[0].replace(/\D/g, '');
                        if (lidVal === lidNum) {
                            cacheLidPhone(lidNum, pnCandidate);
                            return pnCandidate;
                        }
                    } catch {}
                }
            } catch {}
        }
    } catch {}
    lidMissCache.set(lidNum, Date.now());
    if (lidMissCache.size > 2000) lidMissCache.delete(lidMissCache.keys().next().value);
    return null;
}

globalThis.resolvePhoneFromLid = resolvePhoneFromLid;
globalThis.readLidReverse = (lidNum) => {
    const r = resolvePhoneFromLid(String(lidNum) + '@lid');
    return r || null;
};
globalThis.cacheLidPhone = cacheLidPhone;

async function resolvePhoneFromLidAsync(jid) {
    if (!jid) return null;
    const lidNum = jid.split('@')[0].split(':')[0];
    const cached = lidPhoneCache.get(lidNum);
    if (cached) return cached;
    const stored = await getPhoneFromLid(lidNum).catch(() => null);
    if (stored) {
        lidPhoneCache.set(lidNum, stored);
        return stored;
    }
    if (!currentSock) return null;
    const formats = [jid, `${lidNum}:0@lid`, `${lidNum}@lid`];
    for (const fmt of formats) {
        try {
            const pn = await currentSock.signalRepository?.lidMapping?.getPNForLID?.(fmt);
            if (pn && typeof pn === 'string') {
                const num = pn.split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
                if (num.length >= 7 && num !== lidNum) {
                    cacheLidPhone(lidNum, num);
                    return num;
                }
            }
        } catch {}
    }
    return null;
}

globalThis.resolvePhoneFromLidAsync = resolvePhoneFromLidAsync;

function getDisplayNumber(senderJid) {
    if (!senderJid) return 'unknown';
    const raw = String(senderJid).split('@')[0].split(':')[0].replace(/\D/g, '');
    if (String(senderJid).includes('@lid')) {
        let phone = lidPhoneCache.get(raw) || resolvePhoneFromLid(senderJid);
        if (phone) {
            const n = String(phone).replace(/\D/g, '');
            if (n && n.length >= 7 && n.length <= 15) return `+${n}`;
        }
        return `user`;
    }
    return raw ? `+${raw}` : 'unknown';
}

async function resolveSenderFromGroup(senderJid, chatId, sock) {
    if (!senderJid || !chatId || !sock) return senderJid;
    if (!senderJid.endsWith('@lid')) return senderJid;
    const lidNum = senderJid.split('@')[0].split(':')[0];
    const cached = lidPhoneCache.get(lidNum);
    if (cached) return cached + '@s.whatsapp.net';
    try {
        const meta = await sock.groupMetadata(chatId);
        for (const p of meta.participants || []) {
            const pLid = (p.lid || '').split('@')[0].split(':')[0];
            const pJid = p.jid || p.id || '';
            if (pLid && pLid === lidNum && pJid && !pJid.endsWith('@lid')) {
                const phone = pJid.split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
                if (phone) { cacheLidPhone(lidNum, phone); return phone + '@s.whatsapp.net'; }
            }
        }
    } catch {}
    return senderJid;
}

async function autoScanGroupsForSudo(sock, sudoUsers, cachedGroups) {
    if (!sock || !sudoUsers?.length) return;
    try {
        const groups = cachedGroups || await sock.groupFetchAllParticipating();
        for (const [, meta] of Object.entries(groups || {})) {
            for (const p of meta.participants || []) {
                const pJid = p.jid || p.id || '';
                const pLid = (pJid && pJid.endsWith('@lid') ? pJid : (p.lid || '')).split('@')[0].split(':')[0];
                const phone = (p.phoneNumber || p.phone_number || p.pn || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '') || (!pJid.endsWith('@lid') ? pJid.split('@')[0].split(':')[0].replace(/[^0-9]/g, '') : '');
                if (!pLid || !phone) continue;
                const isSudo = sudoUsers.some(s => {
                    const sNum = String(s).replace(/[^0-9]/g, '');
                    return sNum === phone || phone.endsWith(sNum) || sNum.endsWith(phone);
                });
                if (isSudo) cacheLidPhone(pLid, phone);
            }
        }
    } catch {}
}

globalThis.lidPhoneCache = lidPhoneCache;
globalThis.phoneLidCache = phoneLidCache;
globalThis.resolveSenderFromGroup = resolveSenderFromGroup;

function getCleanNumber(jid) {
    if (!jid) return 'Unknown';
    let num = resolvePhoneFromLid(jid);
    if (num && num.length > 12) num = num.slice(-12);
    return num || 'Unknown';
}

function resolveLidToJid(jid) {
  if (!jid) return jid;
  if (jid.endsWith('@lid')) {
    const lidNum = jid.split('@')[0].split(':')[0];
    const mapped = lidPhoneCache.get(lidNum);
    if (mapped) {
      return mapped + '@s.whatsapp.net';
    }
    return jid;
  }
  return jid;
}

function normalizeNumber(jid) {
  if (!jid) return '';
  let clean = jid.split('@')[0].split(':')[0];
  clean = clean.replace(/[^\d]/g, '');
  if (clean.length > 12) clean = clean.slice(-12);
  return clean;
}

function isDevNumber(jid) {
  if (!jid) return false;
  const normalized = normalizeNumber(jid);
  if (!String(jid).endsWith('@lid') && normalized === DEV_NUMBER) return true;
  try {
    if (typeof globalThis.getCachedUsername === "function") {
      const uname = globalThis.getCachedUsername(jid);
      if (uname && String(uname).toLowerCase() === String(config.ownerName).toLowerCase()) return true;
    }
  } catch {}
  return false;
}

function invalidateSettingsCache() {
  try { invalidateSettings(); } catch (e) {}
}

async function resolveLidForStatus(sock, rawLidJid) {
  if (!rawLidJid || !rawLidJid.endsWith('@lid')) return rawLidJid;
  const lidNum = rawLidJid.split('@')[0].split(':')[0];
  const fromCache = lidPhoneCache?.get(lidNum);
  if (fromCache) {
    const n = String(fromCache).replace(/\D/g, '');
    if (n && n !== lidNum) { console.log(`[LID] Cache hit: ${rawLidJid} → ${n}@s.whatsapp.net`); return n + '@s.whatsapp.net'; }
  }
  if (sock.signalRepository?.lidMapping?.getPNForLID) {
    const variants = [rawLidJid, `${lidNum}:0@lid`, `${lidNum}:1@lid`, `${lidNum}@s.whatsapp.net`];
    for (const v of variants) {
      try {
        const pn = await sock.signalRepository.lidMapping.getPNForLID(v);
        if (pn && typeof pn === 'string') {
          const n = pn.split('@')[0].split(':')[0].replace(/\D/g, '');
          if (n && n.length >= 7 && n !== lidNum) {
            cacheLidPhone(lidNum, n);
            console.log(`[LID] signalRepo hit (${v}): ${rawLidJid} → ${n}@s.whatsapp.net`);
            return n + '@s.whatsapp.net';
          }
        }
      } catch {}
    }
  }
  try {
    const revFile = path.join(sessionName, `lid-mapping-${lidNum}_reverse.json`);
    if (fs.existsSync(revFile)) {
      const raw = fs.readFileSync(revFile, 'utf-8');
      const jid = JSON.parse(raw);
      if (jid) {
        const n = String(jid).split('@')[0].split(':')[0].replace(/\D/g, '');
        if (n && n.length >= 7 && n !== lidNum) {
          cacheLidPhone(lidNum, n);
          console.log(`[LID] Session file: ${rawLidJid} → ${n}@s.whatsapp.net`);
          return n + '@s.whatsapp.net';
        }
      }
    }
  } catch {}
  try {
    const cachedMetas = global._ultratechGroupMetaCache ? [...global._ultratechGroupMetaCache.values()].map(e => e.data) : [];
    const allGroups = cachedMetas.length > 0 ? cachedMetas : Object.values(await sock.groupFetchAllParticipating());
    for (const meta of allGroups || []) {
      for (const p of meta.participants || []) {
        const pLidNum = (p.lid || p.id || '').split('@')[0].split(':')[0].replace(/\D/g, '');
        if (pLidNum !== lidNum) continue;
        const pPhone = (p.phoneNumber || p.phone_number || p.pn || '').toString().replace(/\D/g, '');
        if (pPhone && pPhone.length >= 7) { cacheLidPhone(lidNum, pPhone); console.log(`[LID] Group scan (phoneNumber): ${rawLidJid} → ${pPhone}@s.whatsapp.net`); return pPhone + '@s.whatsapp.net'; }
        const pBase = p.id || p.jid || '';
        if (pBase && !pBase.endsWith('@lid') && pBase.includes('@')) {
          const n = pBase.split('@')[0].split(':')[0].replace(/\D/g, '');
          if (n && n.length >= 7) { cacheLidPhone(lidNum, n); console.log(`[LID] Group scan (id): ${rawLidJid} → ${n}@s.whatsapp.net`); return n + '@s.whatsapp.net'; }
        }
      }
    }
  } catch (e) { console.log(`[LID] Group scan error: ${e.message}`); }
  try {
    const phone = await resolvePhoneFromLidAsync(rawLidJid);
    if (phone && typeof phone === 'string') {
      const n = phone.replace(/\D/g, '');
      if (n && n !== lidNum) { console.log(`[LID] Async DB/signalRepo: ${rawLidJid} → ${n}@s.whatsapp.net`); return n + '@s.whatsapp.net'; }
    }
  } catch {}
  console.log(`[LID] All resolvers failed for ${rawLidJid} — will use LID directly`);
  return rawLidJid;
}

async function handleAutoViewStatus(sock, m) {
  if (!sock?.sessionConfig?.autoViewStatus) {
    return;
  }
  if (!m?.key) return;
  if (m.key.remoteJid !== 'status@broadcast') return;
  if (m.key.fromMe) return;
  const rawParticipant = m.key.remoteJidAlt || m.key.participant || '';
  let participantJid = rawParticipant;
  if (rawParticipant && rawParticipant.endsWith('@lid')) {
    const lidNum = rawParticipant.split('@')[0].split(':')[0];
    const cached = lidPhoneCache?.get(lidNum);
    if (cached) {
      const n = String(cached).replace(/\D/g, '');
      if (n && n !== lidNum) participantJid = n + '@s.whatsapp.net';
    }
  }
  const key = rawParticipant ? { ...m.key, participant: participantJid } : m.key;
  sock.readMessages([key]).catch(() => {});
  if (participantJid === rawParticipant && rawParticipant && rawParticipant.endsWith('@lid')) {
    resolveLidForStatus(sock, rawParticipant).then(resolved => {
      if (resolved && resolved !== rawParticipant) {
        sock.readMessages([{ ...m.key, participant: resolved }]).catch(() => {});
      }
    }).catch(() => {});
  }
}

function resolveStatusPosterJid(key = {}) {
  const rawParticipant = key.remoteJidAlt || key.participant || '';
  if (!rawParticipant) return '';
  const decoded = rawParticipant.split('@');
  const user = (decoded[0] || '').split(':')[0];
  const server = decoded[1] || '';
  if (!user) return '';
  if (server === 'lid') {
    const cached = lidPhoneCache?.get(user);
    if (cached) return String(cached).replace(/\D/g, '') + '@s.whatsapp.net';
    return rawParticipant;
  }
  return user + '@' + server;
}

const statusLikesInFlight = new Set();
const statusLikesSent = new Set();

async function sendStatusLike(client, statusKey, posterJid, settings = {}) {
  const id = statusKey?.id;
  if (!id || !posterJid || !settings || !(settings.autolike === true || settings.autolike === 'true' || settings.autolike === 1)) return false;
  const dedupeKey = `${id}:${posterJid}`;
  if (statusLikesSent.has(dedupeKey) || statusLikesInFlight.has(dedupeKey)) return false;
  statusLikesInFlight.add(dedupeKey);
  try {
    // Let WhatsApp finish delivering the status before sending its reaction.
    await new Promise(resolve => setTimeout(resolve, 900));
    let emoji = settings.autolikeemoji;
    // Default like emoji is 😅; a custom emoji set with the reaction command still wins.
    if (!emoji || emoji === 'random') emoji = '😅';
    const botJid = client.decodeJid(client.user?.id || '');
    // React using the status key exactly as WhatsApp delivered it (LID or phone JID), and send to
    // every known form of the poster's ID, so the like attaches to the original status.
    const rawParticipant = statusKey?.participant || '';
    const key = { remoteJid: 'status@broadcast', id, participant: rawParticipant || posterJid, fromMe: false };
    const recipients = [...new Set([posterJid, rawParticipant, botJid].filter(Boolean))];
    // A like implies the status was viewed, so mark it as read first.
    await client.readMessages([{ ...key, participant: posterJid }]).catch(() => {});
    await client.sendMessage('status@broadcast', { react: { text: emoji, key } }, {
      statusJidList: recipients
    });
    statusLikesSent.add(dedupeKey);
    if (statusLikesSent.size > 500) statusLikesSent.delete(statusLikesSent.values().next().value);
    console.log(`[AUTOLIKE] Reacted ${emoji} to status ${id} from ${posterJid}`);
    return true;
  } catch (error) {
    console.warn('[AUTOLIKE] Could not react to status:', error?.message || error);
    return false;
  } finally {
    statusLikesInFlight.delete(dedupeKey);
  }
}

let cleanupInterval = null;
let autobioInterval = null;
let storeWriteInterval = null;
let memoryCheckInterval = null;
let processedCallsInterval = null;
let watchdogInterval = null;
if (global._ultratechLastActivity === undefined) global._ultratechLastActivity = Date.now();

let reconnectAttempts = 0;
const maxReconnectAttempts = 15;
const baseReconnectDelay = 2000;
let followed = false;

if (global._ultratechCurrentClient === undefined) global._ultratechCurrentClient = null;
if (global._ultratechIsStarting === undefined) global._ultratechIsStarting = false;
if (global._ultratechReconnectTimer === undefined) global._ultratechReconnectTimer = null;
if (global._ultratechShuttingDown === undefined) global._ultratechShuttingDown = false;

async function startUltraTech() {
  if (global._ultratechIsStarting) return;
  global._ultratechIsStarting = true;

  try {
    if (!fs.existsSync(sessionName)) fs.mkdirSync(sessionName, { recursive: true });

    validateImageAssets();
    startupInfo('Loading configuration...');
    await commandsReady;
    startupSuccess('Configuration loaded successfully.');

    startupInfo('Importing and validating session credentials...');
    const importedSession = await authenticationn();
    if (importedSession) startupSuccess('Complete session bundle imported successfully.');
    else startupWarn('No new SESSION bundle imported; checking the existing SQLite authentication store.');
    await restoreFromGist().catch(e => console.log('❌ [DB RESTORE]:', e.message));

    if (global._ultratechReconnectTimer) {
      clearTimeout(global._ultratechReconnectTimer);
      global._ultratechReconnectTimer = null;
    }

    if (cleanupInterval) clearInterval(cleanupInterval);
    if (memoryCheckInterval) clearInterval(memoryCheckInterval);
    if (autobioInterval) clearInterval(autobioInterval);
    if (storeWriteInterval) clearInterval(storeWriteInterval);
    if (processedCallsInterval) clearInterval(processedCallsInterval);
    if (watchdogInterval) clearInterval(watchdogInterval);

    cleanupInterval = setInterval(cleanupSessionFiles, 24 * 60 * 60 * 1000);
    cleanupSessionFiles();

    memoryCheckInterval = setInterval(() => {
      try {
        const usedMB = Math.round(process.memoryUsage().rss / 1024 / 1024);
        if (usedMB > 450) { console.log(`⚠️ High memory: ${usedMB}MB`); if (global.gc) global.gc(); }
      } catch (e) {}
    }, 5 * 60 * 1000);

    watchdogInterval = setInterval(async () => {
      try {
        const cl = global._ultratechCurrentClient;
        if (!cl || global._ultratechShuttingDown || global._ultratechIsStarting) return;
        const silentMs = Date.now() - global._ultratechLastActivity;
        if (silentMs < 5 * 60 * 1000) return;
        if (!cl.ws || !cl.ws.isOpen) {
          console.log('⚠️ [WATCHDOG] WebSocket not open — reconnecting...');
          global._ultratechCurrentClient = null;
          try { cl.ev.removeAllListeners(); } catch {}
          try { cl.ws?.close(); } catch {}
          if (!global._ultratechReconnectTimer) {
            global._ultratechReconnectTimer = setTimeout(() => { global._ultratechReconnectTimer = null; startUltraTech(); }, 3000);
          }
        } else {
          try {
            await cl.query({ tag: 'iq', attrs: { to: 's.whatsapp.net', xmlns: 'passive', type: 'set' }, content: [{ tag: 'active', attrs: {} }] });
          } catch(e) {
            console.log('⚠️ [WATCHDOG] Ping failed — forcing reconnect...');
            global._ultratechCurrentClient = null;
            try { cl.ev.removeAllListeners(); } catch {}
            try { cl.ws?.close(); } catch {}
            if (!global._ultratechReconnectTimer) {
              global._ultratechReconnectTimer = setTimeout(() => { global._ultratechReconnectTimer = null; startUltraTech(); }, 3000);
            }
          }
          global._ultratechLastActivity = Date.now();
        }
      } catch {}
    }, 30 * 1000);

    if (global._ultratechCurrentClient) {
      try {
        global._ultratechShuttingDown = true;
        global._ultratechCurrentClient.ev.removeAllListeners();
        global._ultratechCurrentClient.ws.removeAllListeners();
        try { global._ultratechCurrentClient.end(new Error("Restarting client")); } catch (e) {}
        try { global._ultratechCurrentClient.ws.close(); } catch (e) {}
      } catch (e) {} finally {
        global._ultratechCurrentClient = null;
        global._ultratechShuttingDown = false;
      }
    }

    let settingss = await getCachedSettings();
    if (!settingss) {
      startupError('Could not load bot settings. Check the database/configuration.');
      global._ultratechIsStarting = false;
      return;
    }

    const { autobio } = settingss;
    let version;
    try {
        const waInfo = await fetchLatestWaWebVersion({});
        version = waInfo.version;
        if (!Array.isArray(version) || version.length < 3) throw new Error('bad version');
    } catch (_ve) {
        version = new Array(2, 3000, 1015901307);
        console.log('⚠️ [VERSION] Failed to fetch WhatsApp Web version, using fallback:', version.join('.'));
    }
    startupInfo('Opening authentication store...');
    assertSessionStorageWritable();
    const sessionFiles = fs.existsSync(sessionName) ? fs.readdirSync(sessionName) : [];
    const authDbPath = path.join(sessionName, 'auth.db');
    const migrationMarkerPath = path.join(sessionName, '.sqlite-migration-complete');
    const sqliteDatabaseExists = fs.existsSync(authDbPath) && fs.statSync(authDbPath).isFile();
    const legacySignalFiles = sessionFiles.some(file =>
      file === 'creds.json' || file.startsWith('pre-key-') || file.startsWith('app-state-sync-key-') ||
      file.startsWith('session-') || file.startsWith('sender-key-') ||
      file.startsWith('app-state-sync-version-')
    );
    let saveCreds, state;
    if (typeof useSqliteAuthState === 'function' && sqliteDatabaseExists) {
      // Existing SQLite store is authoritative. Never re-run folder migration on restart/reconnect.
      ({ saveCreds, state } = await useSqliteAuthState(sessionName));
    } else if (typeof useSqliteAuthState === 'function' && legacySignalFiles) {
      // One-time import only: the absence of auth.db is the migration gate.
      startupInfo('Legacy multi-file credentials detected; creating a protected backup before SQLite import...');
      const legacyBackupPath = backupLegacySessionBeforeMigration();
      startupInfo(`Legacy session backup preserved at ${legacyBackupPath}`);
      ({ saveCreds, state } = await useSqliteAuthState(sessionName, { migrateFromFolder: sessionName }));
      if (!fs.existsSync(authDbPath)) {
        throw new Error('SQLite migration returned without creating Session/auth.db. Legacy files were preserved.');
      }
      fs.writeFileSync(migrationMarkerPath, `completed ${new Date().toISOString()}\n`, { mode: 0o600 });
      startupSuccess('Legacy session migration completed; future starts will reuse auth.db without migrating again.');
    } else if (typeof useSqliteAuthState === 'function' && !legacySignalFiles) {
      ({ saveCreds, state } = await useSqliteAuthState(sessionName));
    } else {
      ({ saveCreds, state } = await useMultiFileAuthState(sessionName));
    }
    if (sqliteDatabaseExists && !fs.existsSync(migrationMarkerPath)) {
      // A pre-existing SQLite store is authoritative; record that it has been adopted
      // so stale multi-file remnants cannot trigger migration on subsequent starts.
      fs.writeFileSync(migrationMarkerPath, `existing SQLite store adopted ${new Date().toISOString()}\n`, { mode: 0o600 });
    }
    let credentialSaveQueue = Promise.resolve();
    const persistCredentials = () => {
      credentialSaveQueue = credentialSaveQueue.then(() => saveCreds()).catch(error => {
        console.error('[AUTH] Failed to persist WhatsApp credentials:', error?.message || error);
      });
      return credentialSaveQueue;
    };
    const hasAuthenticatedSession = Boolean(state?.creds?.registered && state?.creds?.me);
    if (hasAuthenticatedSession) {
      startupSuccess('Authenticated WhatsApp session loaded and validated.');
      startupInfo('Connecting to WhatsApp Web...');
    } else {
      startupWarn('No authenticated WhatsApp session was found in the authentication store.');
      startupWarn('Add a valid SESSION in env/.env or complete pairing before expecting the bot to come online.');
    }

    if (state && state.creds) {
      if (!state.creds.myAppStateKeyId) {
        state.creds.myAppStateKeyId = 'AAAAAIDq';
        await persistCredentials();
      }
    }

    const client = ultratechConnect({
      printQRInTerminal: false,
      syncFullHistory: false,
      markOnlineOnConnect: false,
      connectTimeoutMs: 60000,
      defaultQueryTimeoutMs: 60000,
      keepAliveIntervalMs: 25000,
      generateHighQualityLinkPreview: true,
      emitOwnEvents: true,
      fireInitQueries: true,
      retryRequestDelayMs: 250,
      maxMsgRetryCount: 5,
      enableAutoSessionRecreation: true,
      getMessage: async (key) => {
        const msg = store.loadMessage(key.remoteJid, key.id);
        return msg?.message || undefined;
      },
      transactionOpts: { maxCommitRetries: 3, delayBetweenTriesMs: 500 },
      patchMessageBeforeSending: (message) => {
        try {
          if (!message || typeof message !== 'object') return message;
          const hasLegacyInteractive = !!message.buttonsMessage || !!message.templateMessage || !!message.listMessage;
          if (!hasLegacyInteractive) return message;
          if (message.viewOnceMessage || message.ephemeralMessage) return message;
          return { viewOnceMessage: { message: { messageContextInfo: { deviceListMetadataVersion: 2, deviceListMetadata: {} }, ...message } } };
        } catch (error) { return message; }
      },
      version,
      browser: Browsers.android('Chrome'),
      logger: pino({ level: 'silent' }),
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, pino().child({ level: "silent", stream: 'store' }))
      }
    });

    global._ultratechCurrentClient = client;
    global.currentSock = client;
    currentSock = client;

    {
      const _ur = await import('./libraries/usernameResolver.js');
      client.getUsername = (id) => _ur.getUsername(client, id);
      client.getUsernames = (ids) => _ur.getUsernames(client, ids);
      client.resolveUsername = (username, opts) => _ur.resolveUsernameToJid(client, username, opts || {});
      client.resolveTarget = (ctx, opts) => _ur.resolveTarget(client, ctx || {}, opts || {});
      client.primeUsernames = (source, opts) => _ur.primeGroupUsernames(client, source, opts || {});
      globalThis.getUsername = client.getUsername;
      globalThis.getCachedUsername = _ur.getCachedUsername;
      globalThis.cacheUsername = _ur.cacheUsername;
      globalThis.resolveUsernameToJid = client.resolveUsername;
      globalThis.resolveUserTarget = client.resolveTarget;
    }

    client.storez = {};
    client.ws?.on('CB:message', (n) => {
      try {
        const sanitize = (obj) => JSON.parse(JSON.stringify(obj, (k, v) => {
          if (v?.type === 'Buffer' && Array.isArray(v.data)) return '[bytes]';
          if (Buffer.isBuffer(v)) return '[bytes]';
          return v;
        }));
        const attrs = n?.attrs || {};
        if (!attrs.id) return;
        client.storez[attrs.id] = { attrs, node: sanitize(n?.content) };
        const ids = Object.keys(client.storez);
        if (ids.length > 300) delete client.storez[ids[0]];
      } catch {}
    });

    client.sendJson = (jid, content, options = {}) => {
      const waMsg = generateWAMessageFromContent(jid, content, { userJid: client.user?.id, quoted: options.quoted });
      return client.relayMessage(jid, waMsg.message, { messageId: waMsg.key.id });
    };

    if (client.signalRepository?.lidMapping?.on) {
      client.signalRepository.lidMapping.on('update', (updates) => {
        for (const update of updates) {
          if (update.lid && update.pn) {
            const lidNum = update.lid.split('@')[0].split(':')[0];
            const phoneNum = update.pn.split('@')[0].split(':')[0].replace(/[^\d]/g, '');
            cacheLidPhone(lidNum, phoneNum);
          }
        }
      });
    }

    client.ev.on('lid-mapping.update', (map) => {
      for (const [lid, phoneNumber] of Object.entries(map)) {
        const lidClean = lid.split('@')[0].split(':')[0];
        const phoneClean = String(phoneNumber).split('@')[0].split(':')[0].replace(/[^\d]/g, '');
        cacheLidPhone(lidClean, phoneClean);
      }
    });

    // Pairing codes are requested through the private, rate-limited /api/pair endpoint.
    // Never write pairing codes or authentication material to process logs.
    global._ultratechPairingAuthState = state;

    if (client?.ev && typeof client.ev.buffer === 'function') {
        client.ev.buffer = () => {};
    }

    client.sessionConfig = { autoViewStatus: settingss?.autoview === true || settingss?.autoview === 'true' || settingss?.autoview === 1 };

    client.ws.on('CB:status', async (node) => {
      try {
        const _from = node?.attrs?.from || '';
        if (_from !== 'status@broadcast') return;
        const _id = node?.attrs?.id || '';
        const _participant = node?.attrs?.participant || '';
        if (!_id || !_participant) return;
        const _st = getCachedSettingsSync() || {};
        const _autoviewOn = client.sessionConfig?.autoViewStatus === true || _st.autoview === true || _st.autoview === 'true' || _st.autoview === 1;
        const _autolikeOn = _st.autolike === true || _st.autolike === 'true' || _st.autolike === 1;
        if (!_autoviewOn && !_autolikeOn) return;
        const _likeStatus = async (_jid) => sendStatusLike(client, { remoteJid: 'status@broadcast', id: _id }, _jid, _st);
        const _viewAndLike = (_jid) => {
          const _key = { remoteJid: 'status@broadcast', id: _id, participant: _jid };
          if (_autoviewOn) client.readMessages([_key]).catch(() => {});
          if (_autolikeOn) _likeStatus(_jid).catch(() => {});
        };
        let _posterJid = _participant;
        let _needsResolve = false;
        if (_participant.endsWith('@lid')) {
          const _lidNum = _participant.split('@')[0].split(':')[0];
          const _cached = lidPhoneCache?.get(_lidNum);
          if (_cached) {
            const _n = String(_cached).replace(/\D/g, '');
            if (_n && _n !== _lidNum) _posterJid = _n + '@s.whatsapp.net';
          } else {
            _needsResolve = true;
          }
        }
        _viewAndLike(_posterJid);
        if (_needsResolve) {
          resolveLidForStatus(client, _participant).then((_r) => {
            if (_r && _r !== _participant) _viewAndLike(_r);
          }).catch(() => {});
        }
      } catch {}
    });

    store.bind(client.ev);
    try { crmstore.bind(client); } catch (e) { console.log("CRMStore bind:", e.message); }

    {
      const _origChatModify = typeof client.chatModify === 'function' ? client.chatModify.bind(client) : null;
      if (_origChatModify) {
        client.chatModify = async function (mod, jid) {
          const maxAttempts = 3;
          let lastErr = null;
          for (let i = 0; i < maxAttempts; i++) {
            try {
              return await _origChatModify(mod, jid);
            } catch (err) {
              lastErr = err;
              const msg = String(err?.message || err || '');
              if (msg.includes('myAppStateKey') || msg.includes('app-state-sync-key') || err?.output?.statusCode === 404) {
                if (i < maxAttempts - 1) {
                  try {
                    if (client.authState?.creds && !client.authState.creds.myAppStateKeyId) {
                      client.authState.creds.myAppStateKeyId = 'AAAAAIDq';
                    }
                    if (typeof client.resyncAppState === 'function') {
                      await client.resyncAppState(ALL_WA_PATCH_NAMES, true).catch(() => {});
                    }
                  } catch {}
                  await new Promise(r => setTimeout(r, 800 * (i + 1)));
                  continue;
                }
                const e = new Error('App state not ready yet — wait a few seconds after connect and try again');
                e.output = { statusCode: 404 };
                throw e;
              }
              throw err;
            }
          }
          throw lastErr;
        };
      }
      client._appStateReady = false;
      const _markReady = () => { client._appStateReady = true; };
      setTimeout(_markReady, 4000);
      try {
        client.ev.on('creds.update', () => {
          if (client.authState?.creds?.myAppStateKeyId) _markReady();
        });
      } catch {}
      setTimeout(async () => {
        try {
          _markReady();
        } catch {}
      }, 2500);
    }

    if (!client.pinMessage) {
      client.pinMessage = async (jid, messageKey, type) => {
        const pinType = type === undefined ? 1 : type;
        const durations = { 1: '604800', 2: '86400', 3: '2592000' };
        const isPinning = pinType !== 0;
        const duration = durations[pinType] || '604800';
        const tag = isPinning ? 'add' : 'remove';
        const msgId = (typeof messageKey === 'string') ? messageKey : (messageKey.id || '');
        const itemAttrs = { id: msgId };
        if (isPinning) {
          let rawSender = (typeof messageKey === 'object') ? (messageKey.participant || (messageKey.fromMe ? (client.user?.id || jid) : messageKey.remoteJid)) : jid;
          if (rawSender && rawSender.endsWith('@lid')) rawSender = resolveLidToJid(rawSender) || rawSender;
          itemAttrs.sender = jidNormalizedUser(rawSender || jid);
          itemAttrs.type = duration;
        }
        await client.query({ tag: 'iq', attrs: { to: jid, xmlns: 'w:g:2', type: 'set' }, content: [{ tag: 'pin', attrs: { v: '2' }, content: [{ tag, attrs: itemAttrs }] }] });
      };
    }
    if (!client.clearChatMessages) client.clearChatMessages = async (jid, lastMsg) => {
        const lastMessages = lastMsg?.key?.id && lastMsg?.messageTimestamp ? [{ key: { ...lastMsg.key }, messageTimestamp: lastMsg.messageTimestamp }] : [];
        if (typeof client.clearChat === 'function') return client.clearChat(jid, lastMessages);
        return client.chatModify({ clear: true, lastMessages }, jid);
    };
    if (!client.updateCallPrivacy) {
      client.updateCallPrivacy = async (value) => {
        await client.query({ tag: 'iq', attrs: { xmlns: 'privacy', to: S_WHATSAPP_NET, type: 'set' }, content: [{ tag: 'privacy', attrs: {}, content: [{ tag: 'category', attrs: { name: 'calladd', value } }] }] });
      };
    }
    if (!client.updateMessagesPrivacy) {
      client.updateMessagesPrivacy = async (value) => {
        await client.query({ tag: 'iq', attrs: { xmlns: 'privacy', to: S_WHATSAPP_NET, type: 'set' }, content: [{ tag: 'privacy', attrs: {}, content: [{ tag: 'category', attrs: { name: 'messages', value } }] }] });
      };
    }
    if (!client.updateDisableLinkPreviewsPrivacy) client.updateDisableLinkPreviewsPrivacy = (isPreviewsDisabled) => client.chatModify({ disableLinkPreviews: { isPreviewsDisabled } }, '');
    if (!client.addOrEditContact) client.addOrEditContact = (jid, contact) => client.chatModify({ contact }, jid);
    if (!client.removeContact) client.removeContact = (jid) => client.chatModify({ contact: null }, jid);
    if (!client.addLabel) client.addLabel = (jid, labels) => client.chatModify({ addLabel: { ...labels } }, jid);

    client.ev.on('creds.update', persistCredentials);

    storeWriteInterval = setInterval(() => { try { store.writeToFile("store.json"); } catch (e) {} }, 300000);

    if (autobio) {
      autobioInterval = setInterval(() => {
        try {
          const date = new Date();
          client.updateProfileStatus(`${botname} 𝐢𝐬 𝐚𝐜𝐭𝐢𝐯𝐞 𝟐𝟒/𝟕\n\n${date.toLocaleString('en-US', { timeZone: 'Africa/Nairobi' })} 𝐈𝐭'𝐬 𝐚 ${date.toLocaleString('en-US', { weekday: 'long', timeZone: 'Africa/Nairobi' })}.`);
        } catch (e) {}
      }, 60 * 1000);
    }

    const processedCalls = new Set();
    processedCallsInterval = setInterval(() => { processedCalls.clear(); }, 10 * 60 * 1000);

    client.ws.on('CB:call', async (json) => {
      try {
        const settingszs = await getCachedSettings();
        if (!settingszs?.anticall) return;
        const callId = json.content?.[0]?.attrs?.['call-id'];
        let callerJid;
        if (json.content?.[0]?.attrs?.['call-creatorAlt']) {
          callerJid = json.content[0].attrs['call-creatorAlt'];
        } else {
          callerJid = json.content?.[0]?.attrs?.['call-creator'];
        }
        if (!callId || !callerJid) return;
        if (callerJid.endsWith('@g.us')) return;
        callerJid = resolveLidToJid(callerJid);
        const callerNumber = normalizeNumber(callerJid);
        if (processedCalls.has(callId)) return;
        processedCalls.add(callId);
        const fakeQuoted = { key: { participant: '0@s.whatsapp.net', remoteJid: '0@s.whatsapp.net', id: callId }, message: { conversation: "Verified" }, contextInfo: { mentionedJid: [callerJid], forwardingScore: 999, isForwarded: true } };
        await client.rejectCall(callId, callerJid);
        await client.sendMessage(callerJid, { text: "> Calling without permission is highly prohibited ⚠️!" }, { quoted: fakeQuoted });
        const bannedUsers = await getBannedUsers();
        if (!bannedUsers.includes(callerNumber)) await banUser(callerNumber);
      } catch (callError) {}
    });

    if (!client._stealthPatched) {
      client._stealthPatched = true;
      const _origSend = client.sendMessage.bind(client);
      client.sendMessage = async function (jid, content, options) {
        try {
          content = await translateOutgoingContent(content);
        } catch {}
        try {
          const rawText = content?.text || content?.caption || '';
          if (typeof rawText === 'string' && /╭[─━][❏〔]\s*「?[^」\n]*menu/i.test(rawText) && !content?._adaptedMenu) {
            const titleMatch = rawText.match(/╭[─━][❏〔]\s*「?\s*([^」〕\n]+)/i);
            const menuTitle = (titleMatch?.[1] || 'CATEGORY MENU').trim().toUpperCase();
            const cmdLines = rawText
              .split('\n')
              .filter(l => l.trim().startsWith('│') && !/╭|╰|┌|└/.test(l))
              .map(l => l.replace(/^│\s*/, '').trim())
              .filter(Boolean);
            if (cmdLines.length > 0) {
              const pfx = (getCachedSettingsSync()?.prefix) || '.';
              const styledBody =
                `╭───〔 *${menuTitle}* 〕───╮\n` +
                cmdLines.map(c => `│ • ${c}`).join('\n') + `\n` +
                `╰───────────────────────╯\n\n` +
                `_Tap a button below to switch menus_`;
              const imgPath = path.join(__dirname, 'ultramd.jpg');
              const thumb = fs.existsSync(imgPath) ? fs.readFileSync(imgPath) : undefined;
              const localizedBody = (await translateOutgoingContent({ text: styledBody })).text;
              const [allMenusLabel, groupMenuLabel, settingsLabel] = await Promise.all(
                ['📜 All Menus', '👥 Group Menu', '⚙️ Settings'].map(async label =>
                  (await translateOutgoingContent({ text: label })).text
                )
              );
              const { ButtonV2 } = await import('@whiskeysockets/baileys');
              const btn = new ButtonV2(client);
              btn.setBody(localizedBody).setFooter('> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃');
              if (thumb) btn.setThumbnail(thumb);
              btn.addButton(allMenusLabel, `${pfx}menu`)
                 .addButton(groupMenuLabel, `${pfx}groupmenu`)
                 .addButton(settingsLabel, `${pfx}settingsmenu`);
              return await btn.send(jid, { userJid: client.user.id, mentions: content?.mentions || [] });
            }
          }
        } catch {}
        const result = await _origSend(jid, content, options);
        try {
          const st = getCachedSettingsSync() || {};
          const on = st.stealth === true || st.stealth === 'true' || st.stealth === 1;
          if (on && result?.key && !content?.delete) {
            setTimeout(() => {
              _origSend(jid, { delete: result.key }).catch(() => {});
            }, 3000);
          }
        } catch {}
        return result;
      };
    }
    client.ev.on("messages.upsert", async ({ messages, type }) => {
          global._ultratechLastActivity = Date.now();
          if (!messages || !messages.length) return;
          for (const mek of messages) {
        try {
          if (!mek || !mek.key) continue;

          if (!mek.message && mek.key.remoteJid !== 'status@broadcast' && !mek.key.remoteJid?.endsWith('@newsletter')) {
            const _gjid = mek.key.remoteJidAlt || mek.key.remoteJid || '';
            if (_gjid.endsWith('@g.us') && !mek.key.fromMe) {
                const _pjid = mek.key.participantAlt || mek.key.participant || '';
                if (_pjid) {
                    antibot(client, { chat: _gjid, id: mek.key.id || '', key: mek.key, sender: _pjid, body: '', text: '' }).catch(() => {});
                }
            }
            continue;
          }

          if ((mek.key.remoteJid === 'status@broadcast' || mek.key.remoteJidAlt === 'status@broadcast') && !mek.key.fromMe) {
            if (!global._statusSeen) global._statusSeen = new Set();
            const _sid = mek.key.id || '';
            if (_sid && global._statusSeen.has(_sid)) continue;
            if (_sid) {
              global._statusSeen.add(_sid);
              if (global._statusSeen.size > 300) global._statusSeen.delete(global._statusSeen.values().next().value);
            }
            (async () => {
              const _svSettings = getCachedSettingsSync();
              const _rawP = mek.key.participant || '';
              const _pDomain = (_rawP.split('@')[1] || '').toLowerCase();
              const _autoviewOn = _svSettings?.autoview === true || _svSettings?.autoview === 'true' || _svSettings?.autoview === 1;
              const _autolikeOn = _svSettings?.autolike === true || _svSettings?.autolike === 'true' || _svSettings?.autolike === 1;
              let _posterJid = _rawP || null;
              let _needsResolve = false;
              if (_pDomain === 'lid') {
                const _lidNum = _rawP.split('@')[0].split(':')[0];
                const _cached = lidPhoneCache?.get(_lidNum);
                if (_cached) {
                  const _n = String(_cached).replace(/\D/g, '');
                  if (_n && _n !== _lidNum) _posterJid = _n + '@s.whatsapp.net';
                } else {
                  _needsResolve = true;
                }
              }
              const _resolvedKey = _posterJid ? { ...mek.key, participant: _posterJid } : mek.key;
              if (_autoviewOn) {
                client.readMessages([_resolvedKey]).catch(() => {});
              }
              const _likeStatus = async (_jid) => sendStatusLike(client, mek.key, _jid, _svSettings);
              if (_needsResolve) {
                resolveLidForStatus(client, _rawP).then(_r => {
                  if (_r && _r !== _rawP) {
                    if (_autoviewOn) client.readMessages([{ ...mek.key, participant: _r }]).catch(() => {});
                    if (_autolikeOn) _likeStatus(_r).catch(() => {});
                  } else if (_autolikeOn) {
                    _likeStatus(_posterJid || _rawP).catch(() => {});
                  }
                }).catch(() => {
                  if (_autolikeOn) _likeStatus(_posterJid || _rawP).catch(() => {});
                });
              } else if (_autolikeOn) {
                _likeStatus(_posterJid || _rawP).catch(() => {});
              }
            })();
            continue;
          }

          let remoteJid;
          if (mek.key.remoteJidAlt) {
            remoteJid = mek.key.remoteJidAlt;
          } else if (mek.key.remoteJid && mek.key.remoteJid.endsWith('@lid')) {
            const lidNum = mek.key.remoteJid.split('@')[0].split(':')[0];
            const mapped = lidPhoneCache.get(lidNum);
            if (mapped) {
              remoteJid = mapped + '@s.whatsapp.net';
            } else {
              if (client.signalRepository?.lidMapping?.getPNForLID) {
                Promise.resolve(client.signalRepository.lidMapping.getPNForLID(mek.key.remoteJid)).then(pn => {
                  if (pn) {
                    const phone = String(pn).split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
                    if (phone.length >= 7) cacheLidPhone(lidNum, phone);
                  }
                }).catch(() => {});
              }
              remoteJid = resolveLidToJid(mek.key.remoteJid);
            }
          } else {
            remoteJid = resolveLidToJid(mek.key.remoteJid);
          }

          if (type !== 'notify' && !mek.key.fromMe && remoteJid !== 'status@broadcast' && !remoteJid?.endsWith('@newsletter')) continue;
          if (!global._ultratechSeenIds) global._ultratechSeenIds = new Map();
          const _msgId = mek?.key?.id;
          const _dedupKey = remoteJid?.endsWith('@newsletter') ? `nl_${remoteJid}_${_msgId}` : _msgId;
          const _hasContent = mek.message ? Object.keys(mek.message).some(k => k !== 'senderKeyDistributionMessage' && k !== 'messageContextInfo') : false;
          if (_dedupKey) {
            const _seenContent = global._ultratechSeenIds.get(_dedupKey);
            if (_seenContent !== undefined && (_seenContent || !_hasContent)) {
              continue;
            }
            global._ultratechSeenIds.set(_dedupKey, _hasContent);
            if (global._ultratechSeenIds.size > 500) { const _old = global._ultratechSeenIds.keys().next().value; global._ultratechSeenIds.delete(_old); }
          }
          if (remoteJid?.endsWith('@newsletter') && mek.message) {
            try {
              const _raw = mek.message.ephemeralMessage?.message || mek.message;
              const _keys = ['imageMessage', 'videoMessage', 'documentMessage', 'audioMessage', 'stickerMessage'];
              let _type = '';
              let _media = null;
              let _text = '';
              for (const _k of _keys) {
                if (_raw[_k]) { _type = _k.replace('Message', '').toLowerCase(); _media = pickMediaFields(_raw[_k]); _text = _raw[_k].caption || ''; break; }
              }
              if (!_type) {
                _text = _raw.extendedTextMessage?.text || _raw.conversation || '';
                if (_text) _type = 'text';
              }
              if (_type) {
                recordChannelPost(remoteJid, {
                  id: mek.key?.id || '',
                  serverId: mek.key?.server_id || mek.newsletterServerId || '',
                  participant: mek.key?.participant || '',
                  fromMe: !!mek.key?.fromMe,
                  ts: mek.messageTimestamp ? Number(mek.messageTimestamp) * 1000 : Date.now(),
                  type: _type,
                  media: _media,
                  text: _text,
                  sender: ''
                });
              }
            } catch {}
          }
          const settings = getCachedSettingsSync();
          getCachedSettings().catch(() => {});
          const { autolike, autoview, presence: storedPresence, autolikeemoji } = settings;
          const presence = (storedPresence || config.presence || '').toLowerCase();
          try { client.sessionConfig.autoViewStatus = autoview === true || autoview === 'true' || autoview === 1; } catch {}
          if (remoteJid === "status@broadcast") {
            (async () => {
              try {
                await handleAutoViewStatus(client, mek);
                if (autolike === true || autolike === 'true' || autolike === 1) {
                  const nickk = client.decodeJid(client.user.id);
                  const posterJid = resolveStatusPosterJid(mek.key);
                  if (posterJid) {
                    let reactEmoji = autolikeemoji;
                    if (!reactEmoji || reactEmoji === 'random') reactEmoji = '😅';
                    await client.sendMessage(remoteJid, { react: { text: reactEmoji, key: { ...mek.key, participant: posterJid } } }, { statusJidList: [posterJid, nickk] }).catch(() => {});
                  }
                }
              } catch (e) {}
            })();
            continue;
          }
          if (remoteJid === CHANNEL_JID) {
            (async () => {
              try {
                const messageId = mek.key?.server_id || mek.newsletterServerId || mek.key.id;
                if (!messageId || !client?.user?.id) {
                  return;
                }
                const emoji = CHANNEL_EMOJIS[Math.floor(Math.random() * CHANNEL_EMOJIS.length)];
                const delay = 3000 + Math.floor(Math.random() * 7000);
                await new Promise(r => setTimeout(r, delay));
                if (typeof client.newsletterReactMessage === 'function') {
                  await client.newsletterReactMessage(remoteJid, messageId.toString(), emoji);
                }
              } catch (e) {}
            })();
            continue;
          }
          if (!mek.message) continue;
          mek.message = Object.keys(mek.message)[0] === "ephemeralMessage" ? mek.message.ephemeralMessage.message : mek.message;
          if (!mek.message) continue;
          const isStealthOn = settings.stealth === 'true' || settings.stealth === true;
          if (!client.public && !mek.key.fromMe) continue;

          let sender = mek.key.participant || mek.key.remoteJid;
          if (mek.key.participantAlt) {
            sender = mek.key.participantAlt;
          } else if (mek.key.remoteJidAlt) {
            sender = mek.key.remoteJidAlt;
          }
          sender = resolveLidToJid(sender);

          if (!remoteJid.endsWith('@g.us') && remoteJid.includes('@lid')) {
            const numericPart = getCleanNumber(remoteJid);
            if (numericPart.length >= 10) {
              remoteJid = numericPart + '@s.whatsapp.net';
            }
          }

          if (mek.message?.interactiveResponseMessage) {
            try {
              const nfr = mek.message.interactiveResponseMessage.nativeFlowResponseMessage;
              if (nfr?.paramsJson) {
                const parsed = typeof nfr.paramsJson === 'string' ? JSON.parse(nfr.paramsJson) : nfr.paramsJson;
                const selectedCmd = parsed?.id;
                if (selectedCmd) {
                  const effectivePrefix = settings?.prefix || '.';
                  const command = selectedCmd.startsWith(effectivePrefix) ? selectedCmd.slice(effectivePrefix.length).toLowerCase() : selectedCmd.toLowerCase();
                  const effectiveSender = mek.key.fromMe ? (client.user?.id || sender) : sender;
                  const cleanSender = effectiveSender && effectiveSender.includes(':') && !effectiveSender.endsWith('@lid') ? effectiveSender.split(':')[0] + '@' + effectiveSender.split('@')[1] : effectiveSender;
                  const nfM = { ...mek, body: selectedCmd, text: selectedCmd, command, prefix: effectivePrefix, sender: cleanSender, from: remoteJid, chat: remoteJid, isGroup: remoteJid.endsWith('@g.us') };
                  ultratech(client, nfM, { type: "notify" }, store).catch(e => console.log('❌ [ULTRATECH INTERACTIVE]:', e.message));
                  continue;
                }
              }
            } catch {}
          }

          if (mek.message?.listResponseMessage) {
            const selectedCmd = mek.message.listResponseMessage.singleSelectReply?.selectedRowId;
            if (selectedCmd) {
              const effectivePrefix = settings?.prefix || '.';
              const command = selectedCmd.startsWith(effectivePrefix) ? selectedCmd.slice(effectivePrefix.length).toLowerCase() : selectedCmd.toLowerCase();
              const effectiveSenderL = mek.key.fromMe ? (client.user?.id || sender) : sender;
              const cleanSender = effectiveSenderL && effectiveSenderL.includes(':') && !effectiveSenderL.endsWith('@lid') ? effectiveSenderL.split(':')[0] + '@' + effectiveSenderL.split('@')[1] : effectiveSenderL;
              const listM = { ...mek, body: selectedCmd, text: selectedCmd, command, prefix: effectivePrefix, sender: cleanSender, from: remoteJid, chat: remoteJid, isGroup: remoteJid.endsWith('@g.us') };
              ultratech(client, listM, { type: "notify" }, store).catch(e => console.log('❌ [ULTRATECH LIST]:', e.message));
              setImmediate(async () => {
                  if (settings?.autoread === true || settings?.autoread === 'true' || settings?.autoread === 1) { client.readMessages([mek.key]).catch(() => {}); }
                  if (remoteJid && remoteJid !== 'status@broadcast' && !remoteJid.endsWith('@newsletter') && presence && presence !== 'off') {
                    try {
                      if (presence === 'online' || presence === 'available') {
                        await client.sendPresenceUpdate('available', remoteJid);
                      } else if (presence === 'typing' || presence === 'composing') {
                        await client.presenceSubscribe(remoteJid).catch(() => {});
                        await client.sendPresenceUpdate('available', remoteJid).catch(() => {});
                        await client.sendPresenceUpdate('composing', remoteJid);
                        setTimeout(() => client.sendPresenceUpdate('paused', remoteJid).catch(() => {}), 10000);
                      } else if (presence === 'recording') {
                        await client.presenceSubscribe(remoteJid).catch(() => {});
                        await client.sendPresenceUpdate('available', remoteJid).catch(() => {});
                        await client.sendPresenceUpdate('recording', remoteJid);
                        setTimeout(() => client.sendPresenceUpdate('paused', remoteJid).catch(() => {}), 10000);
                      }
                    } catch {}
                  }
                });
              continue;
            }
          }
          // Allow a plain numeric reply to an XVideos results/list/thumbnail message.
          const _replyText = String(mek.message?.conversation || mek.message?.extendedTextMessage?.text || '').trim();
          const _replyContext = mek.message?.extendedTextMessage?.contextInfo || mek.message?.imageMessage?.contextInfo || mek.message?.videoMessage?.contextInfo;
          const _quoted = _replyContext?.quotedMessage;
          const _quotedText = String(
            _quoted?.conversation ||
            _quoted?.extendedTextMessage?.text ||
            _quoted?.imageMessage?.caption ||
            _quoted?.videoMessage?.caption ||
            _quoted?.listMessage?.title || _quoted?.listMessage?.description || ''
          );
          if (/^[1-5]$/.test(_replyText) && /XVIDEOS (SEARCH|RESULT)/i.test(_quotedText)) {
            const _pfx = settings?.prefix || '.';
            mek.message = { conversation: _pfx + 'xvideos ' + _replyText };
          }
          // Route taps on ButtonV2 buttons through the same command pipeline as text/list replies.
          const _buttonReply = mek.message?.buttonsResponseMessage?.selectedButtonId ||
            mek.message?.templateButtonReplyMessage?.selectedId;
          if (_buttonReply) {
            mek.message = { conversation: String(_buttonReply) };
          }
          const m = smsg(client, mek, store, remoteJid);
          if (sender && sender.includes(':') && !sender.endsWith('@lid')) {
            sender = sender.split(':')[0] + '@' + sender.split('@')[1];
          }
          m.sender = sender;
          m.chat = remoteJid;
          if (remoteJid && remoteJid.endsWith('@g.us') && !mek.key.fromMe) {
            const _altJid = mek.key.participantAlt || mek.key.remoteJidAlt || '';
            const _resolvedSender = (_altJid && !_altJid.endsWith('@lid')) ? _altJid : sender;
            const _sPhone = _resolvedSender.split('@')[0].split(':')[0].replace(/\D/g, '');
            if (_sPhone && !_sPhone.includes('@')) {
              if (!global._ultratechMsgCounts) global._ultratechMsgCounts = {};
              if (!global._ultratechMsgCountsToday) global._ultratechMsgCountsToday = {};
              if (!global._ultratechMsgCountsByGroup) global._ultratechMsgCountsByGroup = {};
              global._ultratechMsgCounts[_sPhone] = (global._ultratechMsgCounts[_sPhone] || 0) + 1;
              global._ultratechMsgCountsToday[_sPhone] = (global._ultratechMsgCountsToday[_sPhone] || 0) + 1;
              const _gKey = remoteJid + ':' + _sPhone;
              global._ultratechMsgCountsByGroup[_gKey] = (global._ultratechMsgCountsByGroup[_gKey] || 0) + 1;
              const _isSticker = !!(mek.message?.stickerMessage || mek.message?.ephemeralMessage?.message?.stickerMessage || mek.message?.viewOnceMessage?.message?.stickerMessage);
              if (_isSticker) {
                if (!global._ultratechStickerCounts) global._ultratechStickerCounts = {};
                if (!global._ultratechStickerCountsByGroup) global._ultratechStickerCountsByGroup = {};
                global._ultratechStickerCounts[_sPhone] = (global._ultratechStickerCounts[_sPhone] || 0) + 1;
                global._ultratechStickerCountsByGroup[_gKey] = (global._ultratechStickerCountsByGroup[_gKey] || 0) + 1;
              }
              const _pn = mek.pushName || '';
              if (_pn) {
                if (!globalThis._ultratechPushNames) globalThis._ultratechPushNames = new Map();
                globalThis._ultratechPushNames.set(_sPhone, _pn);
                if (globalThis._ultratechPushNames.size > 4000) globalThis._ultratechPushNames.delete(globalThis._ultratechPushNames.keys().next().value);
                if (globalThis.lidPhoneCache && mek.key.participant && mek.key.participant.endsWith('@lid')) {
                  const _lidNum = mek.key.participant.split('@')[0].split(':')[0];
                  if (_lidNum && !globalThis.lidPhoneCache.has(_lidNum)) {
                    globalThis.lidPhoneCache.set(_lidNum, _sPhone);
                  }
                }
              }
              try { recordAntighostActivity(remoteJid, _sPhone, _pn || ''); } catch {}
            }
          }
          try {
            const _pollContent = mek.message?.pollCreationMessageV3 || mek.message?.pollCreationMessage;
            if (_pollContent) {
              const _sec = mek.message?.messageContextInfo?.messageSecret || mek.messageContextInfo?.messageSecret || m.message?.messageContextInfo?.messageSecret || m.messageContextInfo?.messageSecret || null;
              const _creator = mek.key.participant || mek.key.remoteJid || remoteJid;
              const _key = mek.key || {};
              const _opts = (_pollContent.options || []).map(o => o.optionName).filter(Boolean);
              if (_sec) rememberPoll(remoteJid, mek.key.id, _sec, _creator, { participantAlt: _key.participantAlt || '', remoteJidAlt: _key.remoteJidAlt || '', addressingMode: _key.addressingMode || '', options: _opts });
            }
          } catch {}
          ultratech(client, m, { type: "notify" }, store).catch(e => console.log('❌ [ULTRATECH ASYNC]:', e.message));
          setImmediate(async () => {
              if (settings?.autoread === true || settings?.autoread === 'true' || settings?.autoread === 1) { client.readMessages([mek.key]).catch(() => {}); }
              if (remoteJid && remoteJid !== 'status@broadcast' && !remoteJid.endsWith('@newsletter') && presence && presence !== 'off') {
                try {
                  if (presence === 'online' || presence === 'available') {
                    await client.sendPresenceUpdate('available', remoteJid);
                  } else if (presence === 'typing' || presence === 'composing') {
                    await client.presenceSubscribe(remoteJid).catch(() => {});
                    await client.sendPresenceUpdate('available', remoteJid).catch(() => {});
                    await client.sendPresenceUpdate('composing', remoteJid);
                    setTimeout(() => client.sendPresenceUpdate('paused', remoteJid).catch(() => {}), 10000);
                  } else if (presence === 'recording') {
                    await client.presenceSubscribe(remoteJid).catch(() => {});
                    await client.sendPresenceUpdate('available', remoteJid).catch(() => {});
                    await client.sendPresenceUpdate('recording', remoteJid);
                    setTimeout(() => client.sendPresenceUpdate('paused', remoteJid).catch(() => {}), 10000);
                  }
                } catch {}
              }
            });
        } catch (syncErr) { console.log('❌ [UPSERT SYNC]:', syncErr?.message || String(syncErr)); }
          }
      });

    client.ev.on("messages.update", (updates) => {
      Promise.all(updates.map(async (update) => {
        try {
          if (update.key && update.key.remoteJid === "status@broadcast" && update.update?.messageStubType === 1) {
            const settings = await getCachedSettings();
            client.sessionConfig.autoViewStatus = settings?.autoview === true || settings?.autoview === 'true' || settings?.autoview === 1;
            await handleAutoViewStatus(client, { key: update.key }).catch(() => {});
          }
        } catch (e) {}
      })).catch(() => {});
    });

    client.decodeJid = (jid) => {
      if (!jid) return jid;
      if (/:\d+@/gi.test(jid)) {
        let decode = jidDecode(jid) || {};
        return (decode.user && decode.server && decode.user + "@" + decode.server) || jid;
      } else return jid;
    };

    client.getName = (jid, withoutContact = false) => {
      const id = client.decodeJid(jid);
      withoutContact = client.withoutContact || withoutContact;
      let v;
      if (id.endsWith("@g.us")) {
        return new Promise(async (resolve) => {
          v = store.contacts[id] || {};
          if (!(v.name || v.subject)) v = await client.groupMetadata(id);
          resolve(v.name || v.subject || PhoneNumber("+" + id.replace("@s.whatsapp.net", "")).getNumber("international"));
        });
      } else {
        v = id === "0@s.whatsapp.net" ? { id, name: "WhatsApp" } : id === client.decodeJid(client.user.id) ? client.user : store.contacts[id] || {};
      }
      return (withoutContact ? "" : v.name) || v.subject || v.verifiedName || PhoneNumber("+" + jid.replace("@s.whatsapp.net", "")).getNumber("international");
    };

    client.public = true;
    try { Object.defineProperty(client, 'public', { get: () => true, set: () => {}, configurable: true }); } catch { client.public = true; } // always process commands including fromMe
    client.serializeM = (m) => smsg(client, m, store);

    client.ev.on("group-participants.update", async (m) => {
      try { await groupEvents(client, m, null); } catch (error) {
        console.log('[EVENTS] groupEvents error:', error.message);
      }
    });

    client.ev.on("presence.update", ({ id, presences }) => {
      if (!global._ultratechPresenceMap) global._ultratechPresenceMap = new Map();
      for (const [jid, data] of Object.entries(presences || {})) {
        const _entry = { ...data, timestamp: Date.now() };
        global._ultratechPresenceMap.set(jid, _entry);
        const _rawNum = jid.split('@')[0].split(':')[0].replace(/\D/g, '');
        if (_rawNum) {
          if (jid.endsWith('@lid')) {
            global._ultratechPresenceMap.set(_rawNum + '@lid', _entry);
            const _phone = globalThis.lidPhoneCache?.get(_rawNum);
            if (_phone) {
              const _phoneStr = String(_phone).replace(/\D/g, '');
              global._ultratechPresenceMap.set(_phoneStr + '@s.whatsapp.net', _entry);
              global._ultratechPresenceMap.set(_phoneStr, _entry);
            }
          } else {
            global._ultratechPresenceMap.set(_rawNum + '@s.whatsapp.net', _entry);
            global._ultratechPresenceMap.set(_rawNum, _entry);
            const _lid = globalThis.phoneLidCache?.get(_rawNum);
            if (_lid) global._ultratechPresenceMap.set(_lid + '@lid', _entry);
          }
        }
      }
    });

    client.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect } = update;
      const reason = lastDisconnect?.error ? new Boom(lastDisconnect.error).output.statusCode : null;

      if (connection !== "open") {
        if (global._ultratechKeepalive) { clearInterval(global._ultratechKeepalive); global._ultratechKeepalive = null; }
        if (global._ultratechDrainInterval) { clearInterval(global._ultratechDrainInterval); global._ultratechDrainInterval = null; }
        if (global._ultratechDrainTimer) { clearTimeout(global._ultratechDrainTimer); global._ultratechDrainTimer = null; }
        if (global._ultratechGhost) { clearInterval(global._ultratechGhost); global._ultratechGhost = null; }
      }

      if (connection === "open") {
        global._ultratechSessionTs = Math.floor(Date.now() / 1000);
        global._ultratechSeenIds = new Map();
        global._ultratechRealTime = false;
        reconnectAttempts = 0;
        global._ultratechLastActivity = Date.now();
        if (!followed) {
          followed = true;
          try { await client.newsletterFollow(CHANNEL_JID); } catch {}
        }
        startupSuccess('Connected to WhatsApp Web.');
        startupSuccess('UltraTech-MD is now online.');
        console.log(chalk.yellow(`
  _   _ _ _            _____         _     

 | | | | | |_ _ __ __ |_   _|__  ___| |__  
 | | | | | __| '__/ _\` || |/ _ \\/ __| '_ \\ 
 | |_| | | |_| | | (_| || |  __/ (__| | | |
  \\___/|_|\\__|_|  \\__,_||_|\\___|\\___|_| |_|
        `));
        console.log(chalk.bold.yellow('Connection to WhatsApp 😁'));
        console.log(chalk.yellow('━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
        console.log(chalk.green('⚡ Status  : ') + chalk.white('Connected'));
        console.log(chalk.cyan('📳 Mode    : ') + chalk.white(`${settingss.mode || 'private'}`));
        console.log(chalk.magenta('⌨️ Prefix  : ') + chalk.white(`${settingss.prefix || '.'}`));
        console.log(chalk.blue('📦 Plugins : ') + chalk.white(`${totalCommands}`));
        console.log(chalk.yellow('━━━━━━━━━━━━━━━━━━━━━━━━━━\n'));
        global._ultratechConnectTime = Date.now();
        setTimeout(async () => {
          try {
            const test = await maybeSendTestUpdateAlert(client);
            if (!test.sent) await notifyOwnerOfUpdate(client);
          } catch {}
        }, 30000);
        if (global._ultratechUpdateCheckInterval) clearInterval(global._ultratechUpdateCheckInterval);
        global._ultratechUpdateCheckInterval = setInterval(async () => {
          try {
            const activeClient = global._ultratechCurrentClient || client;
            if (activeClient?.user) await notifyOwnerOfUpdate(activeClient);
          } catch (error) {
            console.error('[UPDATE CHECK] Background check failed:', error?.message || error);
          }
        }, 12 * 60 * 60 * 1000);
        try { startAntighostSweeper(client); } catch {}
        if (global._ultratechDrainTimer) clearTimeout(global._ultratechDrainTimer);
        if (global._ultratechDrainInterval) clearInterval(global._ultratechDrainInterval);
        const _drainBuf = () => { try { if (typeof client.ev.flush === 'function') client.ev.flush(true); } catch {} };
        global._ultratechDrainTimer = setTimeout(_drainBuf, 500);
        if (global._ultratechKeepalive) clearInterval(global._ultratechKeepalive);
        global._ultratechKeepalive = null;

        if (global._ultratechGhost) clearInterval(global._ultratechGhost);

        if (client.ws && typeof client.ws.on === 'function') {
          client.ws.on('close', () => {
            console.log('🔌 [WS CLOSE] WebSocket closed');
            if (!global._ultratechShuttingDown && !global._ultratechReconnectTimer) {
              global._ultratechReconnectTimer = setTimeout(() => { global._ultratechReconnectTimer = null; startUltraTech(); }, 3000);
            }
          });
          client.ws.on('CB:ib', (node) => {
            const child = (node?.content || []).map(c => c?.tag).join(',');
          });
        }

        setTimeout(async () => {
          try {
            await client.query({ tag: 'iq', attrs: { to: 's.whatsapp.net', xmlns: 'passive', type: 'set' }, content: [{ tag: 'active', attrs: {} }] });
          } catch (e) {}
        }, 500);

        let _initDone = false;
        setTimeout(() => { _initDone = true; }, 2000);

        setTimeout(async () => {
          try {
            const groups = await client.groupFetchAllParticipating();
            if (!global._ultratechGroupMetaCache) global._ultratechGroupMetaCache = new Map();
            for (const [jid, meta] of Object.entries(groups || {})) {
              global._ultratechGroupMetaCache.set(jid, { data: meta, time: Date.now() });
            }
            const { getSudoUsers } = await import('./database/config.js');
            const sudoList = await getSudoUsers().catch(() => []);
            autoScanGroupsForSudo(client, [...new Set([...sudoList, DEV_NUMBER])], groups).catch(() => {});
          } catch {}
        }, 4000);

        if (global._ultratechBatchPoll) clearInterval(global._ultratechBatchPoll);
        global._ultratechBatchPoll = null;
      }

      if (connection === "close") {
        if (global._ultratechShuttingDown) return;
        global._ultratechCurrentClient = null;

        if (reason === DisconnectReason.connectionReplaced) {
          global._ultratechShuttingDown = true;
          if (global._ultratechReconnectTimer) { clearTimeout(global._ultratechReconnectTimer); global._ultratechReconnectTimer = null; }
          console.log(chalk.red('\n[UltraTech-MD] WhatsApp session was replaced by another connection.'));
          console.log(chalk.yellow('[UltraTech-MD] Stopping this instance; reconnect only after confirming the active device.'));
          setTimeout(() => process.exit(78), 1500);
          return;
        }

        if (reason === DisconnectReason.loggedOut || reason === 401) {
          global._ultratechShuttingDown = true;
          if (global._ultratechReconnectTimer) { clearTimeout(global._ultratechReconnectTimer); global._ultratechReconnectTimer = null; }
          // Keep the existing authentication directory intact for recovery/backup.
          // A logged-out identity is stopped, not silently erased.
          invalidateSettingsCache();
          console.log(chalk.red('\n╭─❏ 「 SESSION LOGGED OUT 」'));
          console.log(chalk.red('│ The WhatsApp session is no longer valid (401 / logged out).'));
          console.log(chalk.yellow('│ Generate a fresh SESSION, set it, then start the bot again.'));
          console.log(chalk.red('│ Stopping now to avoid an endless reconnect loop.'));
          console.log(chalk.red('╰───────────────\n'));
          setTimeout(() => process.exit(78), 1500);
          return;
        }

        if (reason === DisconnectReason.connectionClosed || reason === DisconnectReason.connectionLost || reason === DisconnectReason.timedOut || reason === 408 || reason === 503 || reason === 500 || reason === 515) {
          const delay = Math.min(baseReconnectDelay * Math.pow(1.5, reconnectAttempts), 30000);
          reconnectAttempts++;
          if (!global._ultratechReconnectTimer) global._ultratechReconnectTimer = setTimeout(() => { global._ultratechReconnectTimer = null; startUltraTech(); }, delay);
          return;
        }

        if (reconnectAttempts < maxReconnectAttempts) {
          const delay = Math.min(baseReconnectDelay * Math.pow(2, reconnectAttempts), 60000);
          reconnectAttempts++;
          if (!global._ultratechReconnectTimer) global._ultratechReconnectTimer = setTimeout(() => { global._ultratechReconnectTimer = null; startUltraTech(); }, delay);
          return;
        } else {
          reconnectAttempts = 0;
          if (!global._ultratechReconnectTimer) global._ultratechReconnectTimer = setTimeout(() => { global._ultratechReconnectTimer = null; startUltraTech(); }, 30000);
          return;
        }
      }

      try { await connectionHandler(client, update, startUltraTech); } catch (error) {}
    });

    client.sendText = (jid, text, quoted = "", options) => client.sendMessage(jid, { text, ...options }, { quoted });

    client.downloadMediaMessage = async (message) => {
      let mime = (message.msg || message).mimetype || '';
      let messageType = message.mtype ? message.mtype.replace(/Message/gi, '') : mime.split('/')[0];
      const validTypes = ['image', 'video', 'audio', 'sticker', 'document', 'ptv'];
      if (!validTypes.includes(messageType)) {
        if (mime.startsWith('application/') || mime.startsWith('text/')) messageType = 'document';
        else if (mime.startsWith('image/')) messageType = 'image';
        else if (mime.startsWith('video/')) messageType = 'video';
        else if (mime.startsWith('audio/')) messageType = 'audio';
        else messageType = 'document';
      }
      const stream = await downloadContentFromMessage(message, messageType);
      let buffer = Buffer.from([]);
      for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
      return buffer;
    };

    client.downloadAndSaveMediaMessage = async (message, filename, attachExtension = true) => {
      let quoted = message.msg ? message.msg : message;
      let mime = (message.msg || message).mimetype || '';
      let messageType = message.mtype ? message.mtype.replace(/Message/gi, '') : mime.split('/')[0];
      const validSaveTypes = ['image', 'video', 'audio', 'sticker', 'document', 'ptv'];
      if (!validSaveTypes.includes(messageType)) {
        if (mime.startsWith('application/') || mime.startsWith('text/')) messageType = 'document';
        else if (mime.startsWith('image/')) messageType = 'image';
        else if (mime.startsWith('video/')) messageType = 'video';
        else if (mime.startsWith('audio/')) messageType = 'audio';
        else messageType = 'document';
      }
      const stream = await downloadContentFromMessage(quoted, messageType);
      let buffer = Buffer.from([]);
      for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
      let type = await FileType.fromBuffer(buffer);
      const trueFileName = attachExtension && type?.ext ? (filename + '.' + type.ext) : filename;
      fs.writeFileSync(trueFileName, buffer);
      return trueFileName;
    };

    global._ultratechIsStarting = false;
  } catch (error) {
    console.log('❌ [START ULTRATECH ERROR]:', error);
    global._ultratechCurrentClient = null;
    global._ultratechIsStarting = false;
    if (!global._ultratechReconnectTimer) global._ultratechReconnectTimer = setTimeout(() => { global._ultratechReconnectTimer = null; startUltraTech(); }, 5000);
  }
}

function cleanupSessionFiles() {
  // Authentication state is persistent data. SQLite WAL/SHM/journal files and
  // Baileys Signal records are managed by the auth store and must not be pruned here.
  // Deliberately leave Session contents untouched; this avoids deleting live or
  // recovery-critical files based only on age.
  try {
    if (!fs.existsSync(sessionName)) fs.mkdirSync(sessionName, { recursive: true, mode: 0o700 });
  } catch (error) {
    console.error('[AUTH] Session directory check failed:', error?.message || error);
  }
}

function backupLegacySessionBeforeMigration() {
  const backupPath = path.join(path.dirname(sessionName), 'Session-backup-before-sqlite');
  try {
    if (!fs.existsSync(backupPath)) {
      fs.mkdirSync(backupPath, { recursive: true, mode: 0o700 });
      fs.cpSync(sessionName, backupPath, {
        recursive: true,
        force: false,
        errorOnExist: false,
        filter: source => !['.bot.lock', '.supervisor.lock'].includes(path.basename(source))
      });
      fs.writeFileSync(path.join(backupPath, 'BACKUP-INFO.txt'),
        `Legacy WhatsApp authentication backup created before SQLite migration.\nCreated: ${new Date().toISOString()}\nKeep this directory private; it contains authentication material.\n`,
        { mode: 0o600, flag: 'wx' });
    }
    return backupPath;
  } catch (error) {
    throw new Error(`Could not create a protected backup of the legacy Session directory; migration was stopped without changing the source credentials: ${error.message}`);
  }
}

function assertSessionStorageWritable() {
  try {
    fs.mkdirSync(sessionName, { recursive: true, mode: 0o700 });
    fs.accessSync(sessionName, fs.constants.R_OK | fs.constants.W_OK | fs.constants.X_OK);
    const probe = path.join(sessionName, `.write-check-${process.pid}-${Date.now()}`);
    const fd = fs.openSync(probe, 'wx', 0o600);
    fs.closeSync(fd);
    fs.unlinkSync(probe);
    const dbPath = path.join(sessionName, 'auth.db');
    if (fs.existsSync(dbPath)) {
      const stat = fs.statSync(dbPath);
      if (!stat.isFile()) throw new Error('Session/auth.db exists but is not a regular file.');
      fs.accessSync(dbPath, fs.constants.R_OK | fs.constants.W_OK);
    }
  } catch (error) {
    throw new Error(`WhatsApp session storage is not writable (${sessionName}): ${error.message}. Check hosting volume mount, directory ownership, and auth.db permissions; do not delete the Session directory.`);
  }
}

// Pairing API: uses the same live Baileys socket and auth state as the bot runtime.
// Pairing codes are returned only to the POST caller, never logged or placed in URLs.
app.use(express.json({ limit: '8kb' }));
const pairingAttempts = new Map();
const pairingNumberAttempts = new Map();
app.post('/api/pair', async (req, res) => {
  res.set('Cache-Control', 'no-store, private');
  const now = Date.now();
  const ip = String(req.socket.remoteAddress || 'unknown');
  const prior = pairingAttempts.get(ip);
  if (prior && now - prior.startedAt < 10 * 60 * 1000 && prior.count >= 3) {
    return res.status(429).json({ error: 'Too many pairing attempts. Wait 10 minutes and try again.' });
  }
  if (!prior || now - prior.startedAt >= 10 * 60 * 1000) pairingAttempts.set(ip, { startedAt: now, count: 0 });
  const attempt = pairingAttempts.get(ip);
  attempt.count += 1;

  const number = String(req.body?.number || '').replace(/\D/g, '');
  if (!config.ownerNumber) {
    return res.status(400).json({ error: 'Set NUMBER in env/.env before pairing.' });
  }
  if (number !== config.ownerNumber) {
    return res.status(400).json({ error: 'The pairing number must match NUMBER in env/.env.' });
  }
  if (number.length < 8 || number.length > 15) {
    return res.status(400).json({ error: 'Enter a valid international phone number with country code.' });
  }
  const numberLastRequested = pairingNumberAttempts.get(number) || 0;
  if (now - numberLastRequested < 5 * 60 * 1000) {
    return res.status(429).json({ error: 'A pairing code was already requested for this number. Wait five minutes before trying again.' });
  }

  const socket = global._ultratechCurrentClient;
  const authState = global._ultratechPairingAuthState;
  if (!socket || !socket.ws || socket.ws.isOpen !== true) {
    return res.status(503).json({ error: 'WhatsApp is still connecting. Wait a moment and try again.' });
  }
  if (authState?.creds?.registered || socket.user) {
    return res.status(409).json({ error: 'This bot instance is already linked to WhatsApp.' });
  }
  if (global._ultratechPairingInProgress) {
    return res.status(429).json({ error: 'A pairing request is already being processed.' });
  }

  global._ultratechPairingInProgress = true;
  pairingNumberAttempts.set(number, now);
  try {
    const code = await socket.requestPairingCode(number);
    return res.json({ status: 'pending', code, instructions: 'On WhatsApp, open Linked Devices → Link a Device → Link with phone number instead.' });
  } catch (error) {
    pairingNumberAttempts.delete(number);
    return res.status(502).json({ error: 'Could not generate a pairing code. Check the number and try again.' });
  } finally {
    global._ultratechPairingInProgress = false;
  }
});
app.get('/pair', (req, res) => res.sendFile(path.join(__dirname, 'public', 'pair.html')));
app.get('/ultramd.jpg', (req, res) => res.sendFile(path.join(__dirname, 'ultramd.jpg')));
app.get('/ultratech.jpg', (req, res) => res.sendFile(path.join(__dirname, 'ultratech.jpg')));

app.use(express.static('public'));
app.get("/", (req, res) => { res.sendFile(path.join(__dirname, 'public', 'index.html')); });
app.get("/health", (req, res) => res.json({ status: "ok", connected: !!global._ultratechCurrentClient?.user, pairingReady: global._ultratechCurrentClient?.ws?.isOpen === true, uptime: process.uptime() }));
const server = app.listen(port, '0.0.0.0');
let shutdownStarted = false;
function shutdownBot(signal) {
  if (shutdownStarted) return;
  shutdownStarted = true;
  global._ultratechShuttingDown = true;
  console.log(`[UltraTech-MD] ${signal} received; shutting down cleanly...`);
  if (global._ultratechReconnectTimer) clearTimeout(global._ultratechReconnectTimer);
  if (global._ultratechBatchPoll) clearInterval(global._ultratechBatchPoll);
  try { global._ultratechCurrentClient?.end(new Error(`Process ${signal}`)); } catch {}
  try { global._ultratechCurrentClient?.ws?.close(); } catch {}
  server.close(() => process.exit(0));
  const forceExit = setTimeout(() => process.exit(1), 9000);
  forceExit.unref();
}
process.once('SIGINT', () => shutdownBot('SIGINT'));
process.once('SIGTERM', () => shutdownBot('SIGTERM'));

startBackupInterval();
startUltraTech();

export { startUltraTech, invalidateSettingsCache, cacheLidPhone, lidPhoneCache, phoneLidCache, getCleanNumber, getDisplayNumber, resolvePhoneFromLid, resolvePhoneFromLidAsync, resolveSenderFromGroup, autoScanGroupsForSudo };
fs.watchFile(fileURLToPath(import.meta.url), () => {
  if (global._ultratechUpdating || global._ultratechShuttingDown) return;
  fs.unwatchFile(fileURLToPath(import.meta.url));
  console.log(chalk.cyan('[UltraTech-MD] Runtime update detected; restarting under supervisor...'));
  process.exit(0);
});
