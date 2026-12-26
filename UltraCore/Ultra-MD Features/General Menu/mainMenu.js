import fs from 'fs';
import path from 'path';
import { ButtonV2 } from '@whiskeysockets/baileys';
import { getGreeting } from '../../libraries/language.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';
import { config } from '../../configuration/settings.js';
import { DateTime } from 'luxon';

const getTimeGreeting = () => {
    try { return getGreeting(); } catch {
        const hour = new Date().getHours();
        if (hour >= 5 && hour < 12) return 'Good morning';
        if (hour >= 12 && hour < 17) return 'Good afternoon';
        if (hour >= 17 && hour < 21) return 'Good evening';
        return 'Good night';
    }
};

const getOnlineDuration = () => {
    const elapsedSeconds = globalThis.ultratechConnectedAt
        ? Math.max(0, Math.floor((Date.now() - globalThis.ultratechConnectedAt) / 1000))
        : Math.floor(process.uptime());
    const mins = Math.floor(elapsedSeconds / 60);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);
    return days ? `${days}d ${hours % 24}h ${mins % 60}m` : hours ? `${hours}h ${mins % 60}m` : `${mins}m`;
};

const getBotTime = () => DateTime.now().setZone(config.timezone || 'Africa/Nairobi').toLocaleString(DateTime.TIME_SIMPLE);

export default {
    name: 'menu',
    aliases: ['commands', 'list', 'cmds', 'm', 'cmd', 'commandlist', 'allcmds'],
    description: 'Displays the ULTRA-MD command menu',
    run: async (context) => {
        const { client, m, mode, pict, botname, prefix, totalCommands } = context;
        const menuImagePath = path.resolve(process.cwd(), 'UltraCore', 'ultramd.jpg');
        const menuImage = fs.existsSync(menuImagePath) ? fs.readFileSync(menuImagePath) : pict;

        await client.sendMessage(m.chat, { react: { text: '🤖', key: m.key } }).catch(() => {});

        const bodyText = m.body || '';
        const cleanText = bodyText.trimStart().slice(prefix.length).trimStart();
        const firstWord = cleanText.split(' ')[0].toLowerCase();

        if (cleanText !== '' && !['menu', 'commands', 'list', 'cmds', 'm', 'help', 'cmd', 'commandlist', 'allcmds'].includes(firstWord)) {
            return sendInteractive(client, m, `╭─❏ 「 Eʀʀᴏʀ 」\n│ Just type *${prefix}menu*.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }

        const greeting = getTimeGreeting();
        const userTag = m.sender.split('@')[0].split(':')[0];

        const menuText =
            `╭───〔 *ULTRA-MD* 〕───╮\n` +
            `│ 👋 ${greeting}, @${userTag}!\n` +
            `│ 👤 *User:* @${userTag}\n` +
            `│ 📳 *Mode:* ${mode}\n` +
            `│ ⌨️ *Prefix:* ${prefix}\n` +
            `│ 📦 *Cmds:* ${totalCommands}\n` +
            `│ ⏱️ *Uptime:* ${getOnlineDuration()}\n` +
            `│ 🕒 *Time:* ${getBotTime()}\n` +
            `╰───────────────────────╯\n\n` +
            `╭───〔 *MAIN CATEGORIES* 〕───╮\n` +
            `│ • *${prefix}groups*\n` +
            `│ • *${prefix}owner*\n` +
            `│ • *${prefix}configuration*\n` +
            `│ • *${prefix}intelligence*\n` +
            `│ • *${prefix}downloads*\n` +
            `│ • *${prefix}general*\n` +
            `│ • *${prefix}utilities*\n` +
            `│ • *${prefix}privacycommands*\n` +
            `╰─────────────────────────╯\n\n` +
            `_ULTRA-MD_`;

        try {
            const btnV2 = new ButtonV2(client);
            btnV2.setBody(menuText)
                .setFooter('> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃')
                .setThumbnail(menuImage)
                .addButton('👥 Groups', `${prefix}groups`)
                .addButton('👑 Owner Control', `${prefix}owner`)
                .addButton('⚙️ Configuration', `${prefix}configuration`);
            await btnV2.send(m.chat, { userJid: client.user.id, mentions: [m.sender] });
        } catch {
            await client.sendMessage(m.chat, {
                image: menuImage,
                caption: menuText + '\n\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃',
                mentions: [m.sender]
            }, { quoted: m });
        }
    }
};
