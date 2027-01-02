import { getSettings, getSudoUsers, getBannedUsers } from '../../database/config.js';
import ownerGuard from '../../utilities/botUtil/ownerAccess.js';
import { botname } from '../../configuration/settings.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';

const isOn = (val) => val === true || val === 'true' || val === 1;
const badge = (val) => (isOn(val) ? '🟢 ON' : '🔴 OFF');

export default {
  name: 'settings',
  aliases: ['config', 'botsettings', 'mysettings', 'set'],
  description: 'Displays all bot settings with descriptions',

  run: async (context) => {
    await ownerGuard(context, async () => {
      const { client, m, prefix } = context;
      const bName = botname || 'UltraTech-MD';

      await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

      const [settings, sudoUsers, bannedUsers, groups] = await Promise.all([
        getSettings(),
        getSudoUsers(),
        getBannedUsers(),
        client.groupFetchAllParticipating().catch(() => ({})),
      ]);

      const groupCount = Object.keys(groups).length;

      const autoReactStatus =
        settings.autoreact === 'dm'
          ? '🟢 DM Only'
          : settings.autoreact === 'gc'
          ? '🟢 GC Only'
          : badge(settings.autoreact);

      const sections = [
        {
          title: '🤖 CORE & GENERAL',
          items: [
            ['Bot Prefix', settings.prefix || '.', `${prefix}prefix !`, 'Command trigger symbol'],
            ['Multi-Prefix', badge(settings.multiprefix), `${prefix}multiprefix on`, 'Respond to any symbol or no prefix'],
            ['Bot Mode', (settings.mode || 'public').toUpperCase(), `${prefix}mode private`, 'Public = all users | Private = owner/sudo'],
            ['Presence', (settings.presence || 'online').toUpperCase(), `${prefix}presence typing`, 'Status shown: online, typing, recording'],
            ['Device Mode', (settings.device || 'default').toUpperCase(), `${prefix}device ios`, 'Button UI style (android / ios / default)'],
            ['Start Message', badge(settings.startmessage), `${prefix}startmessage off`, 'Send welcome alert when bot connects'],
            ['Sticker Pack', settings.packname || bName, `${prefix}stickerwm MyPack`, 'Watermark name on created stickers'],
          ],
        },
        {
          title: '👁️ STATUS & AUTOMATION',
          items: [
            ['Auto-View Status', badge(settings.autoview), `${prefix}autoview on`, 'Automatically view contact status updates'],
            ['Auto-Like Status', badge(settings.autolike), `${prefix}autolike on`, 'React to contact statuses automatically'],
            ['Status Emoji', settings.autolikeemoji || '❤️', `${prefix}reaction 🔥`, 'Emoji used for auto-liking statuses'],
            ['Auto-Read', badge(settings.autoread), `${prefix}autoread on`, 'Send blue ticks on incoming messages'],
            ['Auto-React', autoReactStatus, `${prefix}autoreact on`, 'React to messages (on / dm / gc / off)'],
            ['Auto-Bio', badge(settings.autobio), `${prefix}autobio on`, 'Update WhatsApp bio with live uptime'],
          ],
        },
        {
          title: '🧠 AI & PROTECTION',
          items: [
            ['Auto AI', badge(settings.autoai), `${prefix}autoai on`, 'AI replies to DMs and @mentions'],
            ['Chatbot (PM)', badge(settings.chatbotpm), `${prefix}chatbotpm on`, 'Auto-reply AI chatbot in private chats'],
            ['Anti-Delete', badge(settings.antidelete), `${prefix}antidelete on`, 'Recover deleted messages to your DM'],
            ['Anti-Edit', badge(settings.antiedit), `${prefix}antiedit on`, 'Forward original + edited text to DM'],
            ['Anti-View-Once', badge(settings.antiviewonce), `${prefix}antiviewonce on`, 'Save view-once media to your DM'],
            ['Anti-Call', badge(settings.anticall), `${prefix}anticall on`, 'Reject & block incoming calls'],
            ['Stealth Mode', badge(settings.stealth), `${prefix}stealth on`, 'Auto-delete commands & replies (3s)'],
          ],
        },
      ];

      const body = sections
        .map((sec) => {
          const rows = sec.items
            .map(
              ([name, status, example, desc]) =>
                `┃ ▸ *${name}:* ${status}\n` +
                `┃   _${desc}_\n` +
                `┃   ↳ Ex: \`${example}\``
            )
            .join('\n┃\n');

          return `┏━━〔 *${sec.title}* 〕━━┓\n${rows}\n┗━━━━━━━━━━━━━━━━━━━━━━┛`;
        })
        .join('\n\n');

      const message =
        `⚙️ *${bName.toUpperCase()} CONFIGURATION*\n\n` +
        `📊 *System Overview*\n` +
        `• *Sudo Users:* ${sudoUsers.length}\n` +
        `• *Banned Users:* ${bannedUsers.length}\n` +
        `• *Active Groups:* ${groupCount}\n\n` +
        `${body}\n\n` +
        `💡 _Changes save instantly. Owner & Sudo access only._\n` +
        `> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;

      await sendInteractive(client, m, message);
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
    });
  },
};
