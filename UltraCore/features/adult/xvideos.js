import axios from 'axios';
import * as cheerio from 'cheerio';
import { sendInteractive } from '../../libraries/sendInteractive.js';

export default async (context) => {
    const { client, m, text } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

    if (!text?.trim()) {
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
        return sendInteractive(client, m, `╭─❏ 「 XVIDEOS 」
│ Please provide a search term.
│ Example: .xvideos search term
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
    }
    if (text.length > 150) {
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
        return sendInteractive(client, m, `╭─❏ 「 XVIDEOS 」
│ Keep your search under 150 characters.
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
    }

    const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

    try {
        const searchRes = await axios.get(`https://www.xvideos.com/?k=${encodeURIComponent(text.trim())}&sort=new`, {
            headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
            timeout: 15000
        });

        const $s = cheerio.load(searchRes.data);
        let firstHref = null;
        $s('div.thumb-block a[href^="/video"]').each((i, el) => {
            if (!firstHref) firstHref = $s(el).attr('href');
        });

        if (!firstHref) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, `╭─❏ 「 XVIDEOS 」
│ No results found for "${text.trim()}".
│ Try different search terms.
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }

        const videoUrl = new URL(firstHref, 'https://www.xvideos.com').toString();
        const videoRes = await axios.get(videoUrl, {
            headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
            timeout: 15000
        });

        const html = videoRes.data;
        const getPlayerValue = (method) => {
            const escapedMethod = method.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const pattern = new RegExp(`html5player\\.${escapedMethod}\\(\\s*(['"\\x60])([\\s\\S]*?)\\1\\s*\\)`);
            const value = pattern.exec(html)?.[2];
            return value
                ? value.replace(/\\\\\//g, '/').replace(/&amp;/g, '&')
                : null;
        };

        const highUrl = getPlayerValue('setVideoUrlHigh');
        const lowUrl = getPlayerValue('setVideoUrlLow');
        const thumb = getPlayerValue('setThumbUrl169');
        const videoTitle = getPlayerValue('setVideoTitle') || 'Untitled';
        const mp4Url = highUrl || lowUrl;

        if (!mp4Url || !/^https?:\\/\\//i.test(mp4Url)) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, `╭─❏ 「 XVIDEOS 」
│ The result was found, but its direct video
│ link could not be extracted.
│ Try another result or search phrase.
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }

        const cleanTitle = videoTitle.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 60) || 'xvideos';
        await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });

        await client.sendMessage(m.chat, {
            video: { url: mp4Url },
            mimetype: 'video/mp4',
            fileName: `${cleanTitle}.mp4`,
            caption: `╭─❏ 「 XVIDEOS 」
│ *${videoTitle.slice(0, 100)}*
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`,
            contextInfo: {
                externalAdReply: {
                    title: videoTitle.length > 80 ? videoTitle.substring(0, 77) + '...' : videoTitle,
                    body: 'XVIDEOS',
                    ...(thumb ? { thumbnailUrl: thumb } : {}),
                    sourceUrl: videoUrl,
                    mediaType: 2,
                    renderLargerThumbnail: true
                }
            }
        });
    } catch (error) {
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
        return sendInteractive(client, m, `╭─❏ 「 XVIDEOS ERROR 」
│ Could not retrieve the result.
│ ${String(error.message || 'Request failed').slice(0, 100)}
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
    }
};
