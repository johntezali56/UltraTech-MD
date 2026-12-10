import axios from 'axios';
import * as cheerio from 'cheerio';
import { sendInteractive } from '../../libraries/sendInteractive.js';
import { searchAdultVideoSite } from '../../libraries/siputSearch.js';

const BRAND = '> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃';
const makeReply = (title, lines) => `╭─❏ 「 ${title} 」\n${lines.map(line => `│ ${line}`).join('\n')}\n╰───────────────\n${BRAND}`;

export default async (context) => {
    const { client, m, text } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

    if (!text?.trim()) {
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
        return sendInteractive(client, m, makeReply('XVIDEOS', ['Please provide a search term.', 'Example: .xvideos search term']));
    }
    if (text.length > 150) {
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
        return sendInteractive(client, m, makeReply('XVIDEOS', ['Keep your search under 150 characters.']));
    }

    const fallbackLinks = async () => {
        try {
            const result = await searchAdultVideoSite('xvideos', text.trim(), 5);
            const lines = result.items.map((item, i) => `${i + 1}. ${item.title}\n${item.url}`);
            if (!lines.length) return false;
            await sendInteractive(client, m, makeReply('XVIDEOS SEARCH RESULTS', ['Direct video extraction is unavailable; here are matching pages.', ...lines]));
            return true;
        } catch (error) {
            console.warn('[XVIDEOS] web-search fallback failed:', error.message);
            return false;
        }
    };

    const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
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
            if (await fallbackLinks()) {
                await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
                return;
            }
            throw new Error('No results returned by the site or web-search fallback');
        }

        const videoUrl = new URL(firstHref, 'https://www.xvideos.com').toString();
        const videoRes = await axios.get(videoUrl, {
            headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
            timeout: 15000
        });
        const html = videoRes.data;
        const getPlayerValue = (method) => {
            const escapedMethod = method.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const pattern = new RegExp("html5player\\\\." + escapedMethod + "\\\\(\\\\s*(['\"\\\\x60])([\\\\s\\\\S]*?)\\\\1\\\\s*\\\\)");
            const value = pattern.exec(html)?.[2];
            return value ? value.replace(/\\\//g, '/').replace(/&amp;/g, '&') : null;
        };

        const highUrl = getPlayerValue('setVideoUrlHigh');
        const lowUrl = getPlayerValue('setVideoUrlLow');
        const thumb = getPlayerValue('setThumbUrl169');
        const videoTitle = getPlayerValue('setVideoTitle') || 'Untitled';
        const mp4Url = highUrl || lowUrl;

        if (!mp4Url || !/^https?:\/\//i.test(mp4Url)) {
            if (await fallbackLinks()) {
                await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
                return;
            }
            throw new Error('The result page did not expose a direct video URL');
        }

        const cleanTitle = videoTitle.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 60) || 'xvideos';
        await client.sendMessage(m.chat, {
            video: { url: mp4Url },
            mimetype: 'video/mp4',
            fileName: `${cleanTitle}.mp4`,
            caption: makeReply('XVIDEOS', [`*${videoTitle.slice(0, 100)}*`]),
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
        await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
    } catch (error) {
        if (await fallbackLinks()) {
            await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
            return;
        }
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
        await sendInteractive(client, m, makeReply('XVIDEOS ERROR', [String(error.message || 'Request failed').slice(0, 120)]));
    }
};
