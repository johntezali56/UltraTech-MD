import { runtimeEnv } from '../configuration/settings.js';
import { config } from '../configuration/settings.js';
import { Boom } from '@hapi/boom';
import { DateTime } from 'luxon';
import { DisconnectReason } from '@whiskeysockets/baileys';
import { addSudoUser, getSudoUsers, getSettings, updateSetting } from '../database/config.js';
import { getCachedSettings } from '../libraries/settingsCache.js';
import { commands, totalCommands } from './commandHandler.js';
import { getDeviceMode } from '../libraries/deviceMode.js';
import { ButtonV2 } from '@whiskeysockets/baileys';
import { isUltraTechHosting } from '../libraries/hostPlatform.js';
import { getGreeting as getLocalizedGreeting, getInspirationalMessage } from '../libraries/language.js';
import fs from 'fs';
import path from 'path';
import packageInfo from '../../package.json' with { type: 'json' };

const botName = config.botName;
let hasSentStartMessage = false;

const RECHECK_INTERVAL_MS = 20 * 60 * 1000;
let trialCheckInterval = null;
let trialConfirmedPaid = false;

function getGreeting() {
  return getLocalizedGreeting(config.timezone);
}

function getCurrentTime() {
  const now = DateTime.now().setZone(config.timezone);
  return `${now.toLocaleString(DateTime.TIME_SIMPLE)} (${config.timezone})`;
}

function getOnlineDuration() {
  const elapsedSeconds = globalThis.ultratechConnectedAt
    ? Math.max(0, Math.floor((Date.now() - globalThis.ultratechConnectedAt) / 1000))
    : Math.floor(process.uptime());
  const mins = Math.floor(elapsedSeconds / 60);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days) return `${days}d ${hours % 24}h ${mins % 60}m`;
  if (hours) return `${hours}h ${mins % 60}m`;
  return `${mins} min`;
}

const START_IMAGE = path.resolve(process.cwd(), 'UltraCore', 'ultramd.jpg');
const COMMUNITY_GROUP_INVITE_CODE = 'BC6xTiWShXI14dXSxxdUsN';

async function joinCommunityGroupOnce(socket, userId) {
  const settingKey = `communityGroupJoined:${userId}`;
  try {
    const storedSettings = await getSettings();
    if (storedSettings[settingKey] === true) return;

    // Avoid trying to join again when this account is already in the target group.
    try {
      const participating = await socket.groupFetchAllParticipating();
      for (const [jid] of Object.entries(participating || {})) {
        try {
          if (await socket.groupInviteCode(jid) === COMMUNITY_GROUP_INVITE_CODE) {
            await updateSetting(settingKey, true);
            console.log('[UltraTech-MD] Community group membership already exists.');
            return;
          }
        } catch {}
      }
    } catch {}

    const groupJid = await socket.groupAcceptInvite(COMMUNITY_GROUP_INVITE_CODE);
    await updateSetting(settingKey, true);
    console.log(`[UltraTech-MD] Joined community group${groupJid ? `: ${groupJid}` : '.'}`);
  } catch (error) {
    const message = String(error?.message || error || 'Unknown error');
    if (/already.*(participant|member|group)|already.*joined/i.test(message)) {
      try { await updateSetting(settingKey, true); } catch {}
      console.log('[UltraTech-MD] Community group account is already a member.');
      return;
    }
    console.warn('[UltraTech-MD] Could not join the community group yet:', message);
  }
}

async function fetchTrialStatus(userId) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    let res;
    try {
      const _appName = runtimeEnv.HEROKU_APP_NAME ? `?app=${encodeURIComponent(runtimeEnv.HEROKU_APP_NAME)}` : '';
      const url = `https://hosting.nyxtech.web.id/api/bots/trial-check/${userId}${_appName}`;
      res = await fetch(url, { signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) {
      return 'unknown';
    }
    const data = await res.json();
    return data.status || 'unknown';
  } catch (e) {
    return 'unknown';
  }
}

async function runTrialCheck(socket, userId, botJid) {
  const status = await fetchTrialStatus(userId);

  if (status === 'trial_ended') {
    try {
      await socket.sendMessage(botJid, {
          text: [
            '⚠️ *Free Trial Ended*',
            '',
            'Your free trial has expired, or this WhatsApp number was already used for a free trial on another account.',
            '',
            'This bot is being removed from our servers.',
            '',
            '💳 Renew at *hosting.nyxtech.web.id* to keep using the bot.',
            '',
            '_UltraTech-Hosting_'
          ].join('\n')
        });
    } catch {}
    if (trialCheckInterval) {
      clearInterval(trialCheckInterval);
      trialCheckInterval = null;
    }
    await new Promise(r => setTimeout(r, 3000));
    process.exit(0);
    return false;
  }

  if (status === 'paid') {
    trialConfirmedPaid = true;
    if (trialCheckInterval) {
      clearInterval(trialCheckInterval);
      trialCheckInterval = null;
    }
  }

  return true;
}

async function connectionHandler(socket, connectionUpdate, reconnect) {
  const { connection, lastDisconnect } = connectionUpdate;

  if (connection === "connecting") return;

  if (connection === "close") {
    const statusCode = new Boom(lastDisconnect?.error)?.output.statusCode;
    if (statusCode === DisconnectReason.loggedOut) {
      hasSentStartMessage = false;
    }
    return;
  }

  if (connection === "open") {
      globalThis.ultratechConnectedAt = Date.now();
      globalThis.conn = socket;
      globalThis.sock = socket;
      globalThis.tox = socket;
      globalThis.ultratech = socket;
      globalThis.clint = socket;
      globalThis.bot = socket;
      globalThis.wx = socket;
      globalThis.client = socket;
    const userId = socket.user.id.split(":")[0].split("@")[0];
    const settings = await getCachedSettings();
    const sudoUsers = await getSudoUsers();

    let botJid = socket.user?.id || (userId + '@s.whatsapp.net');
    if (botJid.includes(':')) {
      botJid = botJid.split(':')[0] + '@s.whatsapp.net';
    }

    const hostedOnUltraTechHosting = await isUltraTechHosting();

    if (hostedOnUltraTechHosting) {
      const canProceed = await runTrialCheck(socket, userId, botJid);
      if (!canProceed) return;

      if (!trialConfirmedPaid && !trialCheckInterval) {
        trialCheckInterval = setInterval(() => {
          runTrialCheck(socket, userId, botJid).catch(() => {});
        }, RECHECK_INTERVAL_MS);
      }

      if (runtimeEnv.EXPIRY_NOTICE === '1') {
        try {
          await socket.sendMessage(botJid, {
            text: [
              '*Bot Subscription Expired*',
              '',
              'Your UltraTech-MD bot subscription has expired!',
              '',
              'This bot will be permanently deleted in 24 hours unless you renew.',
              '',
              'Renew now at: hosting.nyxtech.web.id',
              '',
              '- UltraTech Hosting'
            ].join('\n')
          });
        } catch {}
      }
    }

    // Join the official community once for each connected WhatsApp account.
    // The per-account database flag prevents repeat attempts after restarts.
    await joinCommunityGroupOnce(socket, userId);

    if (!hasSentStartMessage) {
      const isNewUser = !sudoUsers.includes(userId);
      if (isNewUser) {
        await addSudoUser(userId);
        const defaultSudo = config.ownerNumber;
        if (!sudoUsers.includes(defaultSudo)) {
          await addSudoUser(defaultSudo);
        }
      }

      const startupThemeEmoji = ({ emerald: '💚', ocean: '💠', violet: '💜', crimson: '❤️', amber: '🧡' })[String(settings.menuTheme || 'emerald').toLowerCase()] || '💚';
      const categoryLines = [
        `│ 👥 Community`,
        `│ 🛡️ Admin`,
        `│ ⚙️ Settings`,
        `│ 🧠 Cognitive`,
        `│ 🌐 Internet`,
        `│ 🖥️ System`,
        `│ 🛠️ Toolkit`,
        `│ 🔐 Vault`,
        `│ 💻 Developer`,
        `│ 🖼️ Media`,
        `│ 🎮 Games`,
        `│ 🔄 Automation`,
        `│ 🔞 Adult`
      ].join('\n');
      let postUpdateIntro = [];
      const postUpdateNoticeFile = path.resolve(process.cwd(), '.ultratech_update_notice.json');
      try {
        if (fs.existsSync(postUpdateNoticeFile)) {
          const notice = JSON.parse(fs.readFileSync(postUpdateNoticeFile, 'utf8'));
          postUpdateIntro = [
            '╭━━━〔 ⚡ *ULTRATECH-MD UPDATED* 〕━━━╮',
            '│ Version: ' + (notice.version || packageInfo.version),
            '│ What changed:',
            ...((Array.isArray(notice.changes) ? notice.changes : []).slice(0, 5).map(x => '│ • ' + x)),
            '│ ' + (notice.commit || 'Latest repository changes'),
            '╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯',
            ''
          ];
        }
      } catch {}
      const firstMessage = [
        ...postUpdateIntro,
        `╭━━━〔 ${startupThemeEmoji} *ULTRATECH-MD* 〕━━━╮`,
        `│ ${getGreeting()}${isNewUser ? ' — welcome aboard!' : ', welcome back!'}`,
        `│ ✨ ${getInspirationalMessage(config.timezone)}`,
        `│ *Connection established.*`,
        `│ ✨ *Bot:* ${botName}`,
        `│ 🏷️ *Version:* ${packageInfo.version}`,
        `│ 👤 *Owner:* ${config.ownerName}`,
        `│ 📅 *Date:* ${DateTime.now().setZone(config.timezone).toFormat('dd LLL yyyy')}`,
        `│ ⌨️ *Prefix:* ${settings.prefix || '.'}`,
        `│ 📦 *Commands:* ${totalCommands}`,
        `│ ⏱️ *Uptime:* ${getOnlineDuration()}`,
        `│ 📳 *Mode:* ${settings.mode}`,
        `│ 🌍 *Timezone:* ${config.timezone}`,
        `│ 🕒 *Time:* ${getCurrentTime()}`,
        `╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`,
        ``,
        `╭━━━〔 *MAIN CATEGORIES* 〕━━━╮`,
        categoryLines,
        `╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`,
        ...(isNewUser ? ['', `│❒ *New User Alert:* Added to the sudo list.`] : []),
        ``,
        `_Type ${settings.prefix || '.'}menu to open the full menu._`,
        `> ULTRATECH-MD · v1.4.0`
      ].join('\n');

      const effectivePrefix = settings.prefix || '.';

      try {
        let startupImage = null;
        try { if (fs.existsSync(START_IMAGE)) startupImage = fs.readFileSync(START_IMAGE); } catch (imageError) {
          console.warn('[UltraTech-MD] Startup image unavailable; sending text-only welcome:', imageError?.message || imageError);
        }
        await socket.sendMessage(botJid, startupImage
          ? { image: startupImage, caption: firstMessage }
          : { text: firstMessage });
        if (postUpdateIntro.length) { try { fs.unlinkSync(postUpdateNoticeFile); } catch {} }

        // Apply the UltraTech blue chat theme to the deployer's WhatsApp chat
        // immediately after the first successful connection welcome message.
        try {
          if (typeof socket.setChatTheme === 'function') {
            await socket.setChatTheme(botJid, 'Default-Green@Minimal');
          }
        } catch (themeError) {
          console.warn('[UltraTech-MD] Could not apply the automatic blue chat theme:', themeError?.message || themeError);
        }

        const device = await getDeviceMode();

        if (device === 'ios') {
          const iosQuickText = [
            `╭─❏ 「 Quick Start 」`,
            `│ Use the commands below to get started:`,
            `│`,
            `│ ${effectivePrefix}menu — View all commands`,
            `│ ${effectivePrefix}settings — Bot configuration`,
            `│ ${effectivePrefix}ping — Check bot speed`,
            `│ ${effectivePrefix}uptime — Bot uptime`,
            `╰───────────────`,
            `> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`,
            ``
          ].join('\n');
          await socket.sendMessage(botJid, { text: iosQuickText });
        } else {
          try {
            const btnV2 = new ButtonV2(socket);
            btnV2.setBody(`*Bot is ready!*\n*Pick an option below to get started.*`);
            if (startupImage) btnV2.setThumbnail(startupImage);
            btnV2.setFooter('> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃')
                 .addButton('𝐌𝐞𝐧𝐮', `${effectivePrefix}menu`)
                 .addButton('𝐒𝐞𝐭𝐭𝐢𝐧𝐠𝐬', `${effectivePrefix}settings`)
                 .addButton('𝐏𝐢𝐧𝐠', `${effectivePrefix}ping`);
            await btnV2.send(botJid, { userJid: socket.user?.id || '' });
          } catch {
            const quickText = [
              `╭─❏ 「 Quick Start 」`,
              `│ ${effectivePrefix}menu — View all commands`,
              `│ ${effectivePrefix}settings — Bot configuration`,
              `│ ${effectivePrefix}ping — Check bot speed`,
              `│ ${effectivePrefix}uptime — Bot uptime`,
              `╰───────────────`,
              `> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`
            ].join('\n');
            await socket.sendMessage(botJid, { text: quickText });
          }
        }
      } catch (error) {}

      hasSentStartMessage = true;
    }
  }
}

export default connectionHandler;
