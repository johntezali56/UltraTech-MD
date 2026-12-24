import { sendWithImage, sendLoading } from '../../libraries/menuImage.js';
import os from 'node:os';
import fs from 'node:fs/promises';
import { botname } from '../../configuration/settings.js';
import { detectHostingPlatform } from '../../libraries/hostPlatform.js';

const mb = value => (value / 1024 / 1024).toFixed(1);
function formatUptime(seconds) {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return [d && `${d}d`, h && `${h}h`, m && `${m}m`, s && `${s}s`].filter(Boolean).join(' ') || '0s';
}
function percent(used, total) {
    return total > 0 ? Math.min(100, Math.max(0, (used / total) * 100)) : 0;
}
function bar(value) {
    const filled = Math.round(value / 10);
    return '▰'.repeat(filled) + '▱'.repeat(10 - filled);
}
function healthLabel(value) {
    return value >= 90 ? '⚠️ High' : value >= 75 ? '🟡 Moderate' : '🟢 Good';
}

export default {
    name: 'status',
    aliases: ['serverstatus', 'health'],
    description: 'Show bot and server health, memory, CPU and disk usage',
    run: async ({ client, m }) => {
        try {
            await client.sendMessage(m.chat, { react: { text: '⏳', key: m.reactKey } });

            const totalRam = os.totalmem();
            const freeRam = os.freemem();
            const usedRam = totalRam - freeRam;
            const ramPct = percent(usedRam, totalRam);

            const proc = process.memoryUsage();
            const rssMB = mb(proc.rss);
            const heapUsedMB = mb(proc.heapUsed);
            const heapTotalMB = mb(proc.heapTotal);
            const cpus = os.cpus() || [];
            const load = os.loadavg();
            const loadPct = cpus.length && load.length ? percent(load[0], cpus.length) : null;

            let diskLine = '│ 💽 *Disk:* Not available on this host\n';
            try {
                const disk = await fs.statfs(process.cwd());
                const diskTotal = Number(disk.blocks) * Number(disk.bsize);
                const diskFree = Number(disk.bavail) * Number(disk.bsize);
                const diskUsed = Math.max(0, diskTotal - diskFree);
                const diskPct = percent(diskUsed, diskTotal);
                diskLine = `│ 💽 *Disk:* ${mb(diskUsed)} / ${mb(diskTotal)} MB (${diskPct.toFixed(1)}%)\n│    ${bar(diskPct)} ${healthLabel(diskPct)}\n`;
            } catch {}

            const platformFallback = process.platform === 'linux' ? 'Linux' : process.platform;
            const platform = await detectHostingPlatform(platformFallback).catch(() => platformFallback);
            const botNum = (client.user?.id || '').split('@')[0].split(':')[0] || 'Unknown';
            const overall = ramPct >= 90 || (loadPct !== null && loadPct >= 90) ? '⚠️ Needs attention' : '🟢 Operational';

            const report =
                `╭─❏ 「 SERVER STATUS 」\n` +
                `│ 🤖 *Bot:* ${botname || 'UltraTech-MD'}\n` +
                `│ 📱 *Number:* +${botNum}\n` +
                `│ 🟢 *Health:* ${overall}\n` +
                `│ ⏱ *Bot Uptime:* ${formatUptime(process.uptime())}\n` +
                `│ 🕒 *Server Uptime:* ${formatUptime(os.uptime())}\n` +
                `│\n╭─❏ 「 MEMORY 」\n` +
                `│ 🧠 *Server RAM:* ${mb(usedRam)} / ${mb(totalRam)} MB (${ramPct.toFixed(1)}%)\n` +
                `│    ${bar(ramPct)} ${healthLabel(ramPct)}\n` +
                `│ ⚙️ *Bot RAM (RSS):* ${rssMB} MB\n` +
                `│ 📦 *Node Heap:* ${heapUsedMB} / ${heapTotalMB} MB\n` +
                `│\n╭─❏ 「 CPU & STORAGE 」\n` +
                `│ 🖥️ *CPU Cores:* ${cpus.length || 'N/A'}\n` +
                `│ 📈 *Load Average:* ${load.map(n => n.toFixed(2)).join(' / ') || 'N/A'} (1/5/15m)\n` +
                (loadPct === null ? '' : `│    *Load/Core:* ${loadPct.toFixed(1)}% (approx.)\n`) +
                diskLine +
                `│\n╭─❏ 「 RUNTIME 」\n` +
                `│ 🌐 *Host:* ${platform}\n` +
                `│ 🧩 *OS:* ${os.type()} ${os.release()}\n` +
                `│ 🟢 *Node.js:* ${process.version}\n` +
                `│ 🏗️ *Architecture:* ${process.arch}\n` +
                `│\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;

            if (await sendLoading(client, m, 'status')) await client.sendMessage(m.chat, { text: report });
            else await sendWithImage(client, m, 'status', report);
            await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
        } catch (error) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            await client.sendMessage(m.chat, { text: `Unable to read server status: ${error.message}` }).catch(() => {});
        }
    }
};
