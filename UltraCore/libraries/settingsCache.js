import { config } from '../configuration/settings.js';
import { getSettings, getSudoUsers, getBannedUsers, getBannedGroups, registerSettingsListener, registerSudoListener, registerBannedListener } from '../database/config.js';

import { getAllowedUsers } from '../database/config.js';
const TTL = 300000;
const _DEFAULTS = { device: config.device, prefix: config.prefix, mode: config.mode, gcpresence: false, antitag: false, antidelete: true, antilink: 'off', chatbotpm: false, packname: config.packName, author: config.author, multiprefix: false, stealth: false, startmessage: true, autoview: false, autoai: false, ultratechagent: false, warn_limit: 3, autobio: false, presence: config.presence, autoread: false, autolike: false, anticall: false, antiviewonce: false, autoreact: false, antidm: false };

let _s = null, _sTime = 0, _sP = null;
let _su = null, _suTime = 0, _suP = null;
let _b = null, _bTime = 0, _bP = null;
let _bg = null, _bgTime = 0, _bgP = null;

const _TIMEOUT_MS = 3000;
function _withTimeout(p, fallback) {
    return Promise.race([p, new Promise(r => setTimeout(() => r(fallback), _TIMEOUT_MS))]);
}

async function getCachedSettings() {
    const now = Date.now();
    if (_s && (now - _sTime) < TTL) return _s;
    if (_sP) return _withTimeout(_sP, _DEFAULTS);
    _sP = (async () => {
        // Keep the last known-good settings if a refresh times out or fails, so sync readers
        // (status autolike/autoview, prefix, mode) never fall back to the all-off defaults.
        try {
            const fresh = await _withTimeout(getSettings(), null);
            if (fresh) { _s = fresh; _sTime = Date.now(); }
        } catch {}
        _sP = null;
        return _s || _DEFAULTS;
    })();
    return _withTimeout(_sP, _DEFAULTS);
}

async function getCachedSudo() {
    const now = Date.now();
    if (_su && (now - _suTime) < TTL) return _su;
    if (_suP) return _withTimeout(_suP, []);
    _suP = (async () => {
        try { _su = await _withTimeout(getSudoUsers(), null); _suTime = Date.now(); } catch {}
        _suP = null;
        return _su || [];
    })();
    return _withTimeout(_suP, []);
}

async function getCachedBanned() {
    const now = Date.now();
    if (_b && (now - _bTime) < TTL) return _b;
    if (_bP) return _withTimeout(_bP, []);
    _bP = (async () => {
        try { _b = await _withTimeout(getBannedUsers(), null); _bTime = Date.now(); } catch {}
        _bP = null;
        return _b || [];
    })();
    return _withTimeout(_bP, []);
}


  let _al = null, _alTime = 0, _alP = null;

  async function getCachedAllowed() {
      const now = Date.now();
      if (_al && (now - _alTime) < 30000) return _al;
      if (_alP) return Promise.race([_alP, new Promise(r => setTimeout(() => r(_al || []), _TIMEOUT_MS))]);
      _alP = (async () => {
          try { _al = await _withTimeout(getAllowedUsers(), null); _alTime = Date.now(); } catch {}
          _alP = null;
          return _al || [];
      })();
      return Promise.race([_alP, new Promise(r => setTimeout(() => r(_al || []), _TIMEOUT_MS))]);
  }

  function invalidateAllowed() { _al = null; _alTime = 0; _alP = null; }

  // Mark settings stale and reload in the background. The old values stay readable via
  // getCachedSettingsSync() meanwhile, instead of reverting to _DEFAULTS (autolike: false).
  function invalidateSettings() { _sTime = 0; _sP = null; getCachedSettings().catch(() => {}); }
function invalidateSudo() { _su = null; _suTime = 0; _suP = null; }
function invalidateBanned() { _b = null; _bTime = 0; _bP = null; }

registerSettingsListener(invalidateSettings);
registerSudoListener(invalidateSudo);
registerBannedListener(invalidateBanned);

setInterval(() => {
    getCachedSettings().catch(() => {});
    getCachedSudo().catch(() => {});
    getCachedBanned().catch(() => {});
}, 60000);

async function getCachedBannedGroups() {
    const now = Date.now();
    if (_bg && (now - _bgTime) < 30000) return _bg;
    if (_bgP) return _withTimeout(_bgP, _bg || []);
    _bgP = (async () => {
        try { const r = await getBannedGroups(); if (Array.isArray(r)) { _bg = r; _bgTime = Date.now(); } } catch {}
        _bgP = null;
        return _bg || [];
    })();
    return _withTimeout(_bgP, _bg || []);
}

function invalidateBannedGroups() { _bg = null; _bgTime = 0; _bgP = null; }

function seedBannedGroups(list) { if (Array.isArray(list)) { _bg = list.slice(); _bgTime = Date.now(); } }

function getCachedSettingsSync() { return _s || _DEFAULTS; }
function getCachedSudoSync() { return _su || []; }
function getCachedBannedSync() { return _b || []; }
function getCachedBannedGroupsSync() { return _bg || []; }

export { getCachedSettings, getCachedSudo, getCachedBanned, getCachedBannedGroups, getCachedAllowed, getCachedSettingsSync, getCachedSudoSync, getCachedBannedSync, getCachedBannedGroupsSync, invalidateSettings, invalidateSudo, invalidateBanned, invalidateBannedGroups, invalidateAllowed, seedBannedGroups };
