import { getGreeting } from '../../libraries/language.js';
import path from 'path';
import { fileURLToPath } from 'url';
import { getCommandCategories, formatCommandList } from '../../libraries/menuCommands.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getUltraTechImage(pict) {
    if (pict && Buffer.isBuffer(pict) && pict.length > 0) return pict;
    const candidates = [
        path.join(process.cwd(), 'toxic.jpg'),
        path.join(process.cwd(), 'media', 'toxic.jpg'),
        path.join(process.cwd(), 'lib', 'toxic.jpg'),
        path.join(process.cwd(), 'assets', 'toxic.jpg'),
        path.join(__dirname, '../../toxic.jpg'),
        path.join(__dirname, '../../media/toxic.jpg'),
        path.join(__dirname, '../../lib/toxic.jpg'),
        path.join(__dirname, '../../assets/toxic.jpg')
    ];
    for (const p of candidates) {
        try {
            if (fs.existsSync(p)) return fs.readFileSync(p);
        } catch {}
    }
    return null;
}

const getTimeGreeting = () => {
    try { return getGreeting(); } catch {
        const hour = new Date().getHours();
        if (hour >= 5 && hour < 12) return 'Good morning';
        if (hour >= 12 && hour < 17) return 'Good afternoon';
        if (hour >= 17 && hour < 21) return 'Good evening';
        return 'Good night';
    }
};

export default {
    name: '18menu',
    aliases: ['nsfwmenu', 'nsfw'],
    description: 'Displays the +18 category commands',
    run: async (context) => {
        const { client, m, mode, botname, prefix, pict } = context;

        client.sendMessage(m.chat, { react: { text: '🔞', key: m.key } }).catch(() => {});

        const effectivePrefix = prefix || '.';
        const greeting = getTimeGreeting();
        const userTag = m.sender.split('@')[0].split(':')[0];
        const nowTime = new Intl.DateTimeFormat('en-US', { timeZone: process.env.BOT_TIMEZONE || process.env.TZ || 'Africa/Nairobi', hour: '2-digit', minute: '2-digit' }).format(new Date());

        const { categories } = await getCommandCategories();
        const registeredCommands = categories.find(category => category.key === 'Adult')?.commands || [];
        const commands = [...new Set([...registeredCommands, ["ass","boobs","hentai","xvideos","googleimg","bingimg","pinsearch","pornpics","imagefap","erome","sexcom","redgifs","pornhub","redtube","youporn","xhamster"].filter(command => registeredCommands.includes(command) || true)])].sort((a, b) => a.localeCompare(b));

        const cmdLines = commands.length > 0
            ? await formatCommandList(commands)
            : '│ ◆ No commands found';

        const menuText =
            `┌── ( 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃 ) ──┐\n` +
            `│ Greetings, @${userTag}\n` +
            `│ Bot: ${botname || 'UltraTech-MD'}\n` +
            `│ Total Commands: ${commands.length}\n` +
            `│ Time: ${nowTime}\n` +
            `│ Prefix: ${effectivePrefix}\n` +
            `│ Mode: ${mode || 'Public'}\n` +
            `│ Library: Baileys\n` +
            `└────────────────────┘\n\n` +
            `┌──『 🔞 +18 』\n` +
            `${cmdLines}\n` +
            `└────────────────────`;

        const imgBuffer = getUltraTechImage(pict);
        if (imgBuffer) {
            await client.sendMessage(m.chat, {
                image: imgBuffer,
                caption: menuText,
                mentions: [m.sender]
            });
        } else {
            await client.sendMessage(m.chat, {
                text: menuText,
                mentions: [m.sender]
            });
        }
    }
};
