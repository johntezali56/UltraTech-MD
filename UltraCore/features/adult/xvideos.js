import axios from 'axios';
import * as cheerio from 'cheerio';
import { createWriteStream } from 'node:fs';
import { stat, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { sendInteractive } from '../../libraries/sendInteractive.js';
import { getSettings, updateSetting } from '../../database/config.js';

const BRAND = '> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃';
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const MAX_DURATION_SECONDS = 15 * 60;
const COOLDOWN_MS = 60 * 60 * 1000;
const UA = 'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36';
const activeChats = new Set();

const makeReply = (title, lines) =>
    '╭─❏ 「 ' + title + ' 」\n' +
    lines.map(line => '│ ' + line).join('\n') +
    '\n╰───────────────\n' + BRAND;

function parseDuration(value) {
    const raw = String(value || '').trim().toLowerCase();
    if (!raw) return null;
    const iso = raw.match(/^pt(?:(\d+(?:\.\d+)?)h)?(?:(\d+(?:\.\d+)?)m)?(?:(\d+(?:\.\d+)?)s)?$/i);
    if (iso) return Number(iso[1] || 0) * 3600 + Number(iso[2] || 0) * 60 + Number(iso[3] || 0);
    if (/^\d+(?:\.\d+)?$/.test(raw)) return Number(raw);
    const clock = raw.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
    if (clock) return Number(clock[1] || 0) * 3600 + Number(clock[2]) * 60 + Number(clock[3]);
    let total = 0;
    let found = false;
    for (const match of raw.matchAll(/(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|min|mins|minute|minutes|sec|secs|second|seconds)/g)) {
        found = true;
        const unit = match[2];
        const amount = Number(match[1]);
        total += amount * (/^h|^hr|^hour/.test(unit) ? 3600 : /^min|^minute/.test(unit) ? 60 : 1);
    }
    return found ? total : null;
}

function playerValue(html, method) {
    const marker = 'html5player.' + method + '(';
    const start = html.indexOf(marker);
    if (start < 0) return null;
    const rest = html.slice(start + marker.length).trimStart();
    const quote = rest[0];
    if (quote !== "'" && quote !== '"' && quote.charCodeAt(0) !== 96) return null;
    const end = rest.indexOf(quote, 1);
    if (end < 0) return null;
    return rest.slice(1, end).replace(/\\\//g, '/').replace(/&amp;/g, '&') || null;
}

function pageDuration(html, $) {
    const directSeconds = parseDuration(playerValue(html, 'setVideoDuration'));
    if (directSeconds !== null) return directSeconds;
    const meta = $('meta[itemprop="duration"]').attr('content') ||
        $('meta[property="video:duration"]').attr('content');
    const metaSeconds = parseDuration(meta);
    if (metaSeconds !== null) return metaSeconds;
    for (const script of $('script[type="application/ld+json"]').toArray()) {
        try {
            const data = JSON.parse($(script).contents().text());
            const stack = Array.isArray(data) ? [...data] : [data];
            while (stack.length) {
                const item = stack.pop();
                if (!item || typeof item !== 'object') continue;
                if (item.duration) {
                    const seconds = parseDuration(item.duration);
                    if (seconds !== null) return seconds;
                }
                for (const value of Object.values(item)) {
                    if (Array.isArray(value)) stack.push(...value);
                    else if (value && typeof value === 'object') stack.push(value);
                }
            }
        } catch {}
    }
    return null;
}

async function downloadVideo(url, referer) {
    const filePath = join(tmpdir(), 'ultratech-xvideos-' + randomUUID() + '.mp4');
    let totalBytes = 0;
    try {
        const response = await axios.get(url, {
            responseType: 'stream',
            timeout: 120000,
            maxContentLength: MAX_VIDEO_BYTES,
            headers: { 'User-Agent': UA, Referer: referer, Accept: 'video/mp4,*/*;q=0.8' }
        });
        const length = Number(response.headers['content-length'] || 0);
        if (length > MAX_VIDEO_BYTES) {
            response.data.destroy();
            throw new Error('Video exceeds the 50 MB limit');
        }
        const limiter = new Transform({
            transform(chunk, encoding, callback) {
                totalBytes += chunk.length;
                if (totalBytes > MAX_VIDEO_BYTES) callback(new Error('Video exceeds the 50 MB limit'));
                else callback(null, chunk);
            }
        });
        await pipeline(response.data, limiter, createWriteStream(filePath));
        const details = await stat(filePath);
        if (!details.size) throw new Error('The video download was empty');
        if (details.size > MAX_VIDEO_BYTES) throw new Error('Video exceeds the 50 MB limit');
        return filePath;
    } catch (error) {
        await unlink(filePath).catch(() => {});
        throw error;
    }
}

export default async (context) => {
    const { client, m, text = '' } = context;
    const rawQuery = String(text).trim();
    const countMatch = rawQuery.match(/(?:^|\s)(\d{1,2})$/);
    const requestedCount = countMatch ? Math.min(3, Math.max(1, Number(countMatch[1]))) : 1;
    const query = (countMatch ? rawQuery.slice(0, countMatch.index).trim() : rawQuery).slice(0, 150);
    const chatKey = m.chat || m.sender || 'global';

    if (!query) {
        return sendInteractive(client, m, makeReply('XVIDEOS', ['Please provide a search term.', 'Example: .xvideos search term 3']));
    }
    if (activeChats.has(chatKey)) {
        return sendInteractive(client, m, makeReply('XVIDEOS', ['A video request is already running in this chat. Please wait for it to finish.']));
    }

    activeChats.add(chatKey);
    try {
        const settings = await getSettings();
        const cooldowns = settings.xvideosCooldowns && typeof settings.xvideosCooldowns === 'object' ? settings.xvideosCooldowns : {};
        const expiresAt = Number(cooldowns[chatKey] || 0);
        if (expiresAt > Date.now()) {
            const minutes = Math.ceil((expiresAt - Date.now()) / 60000);
            activeChats.delete(chatKey);
            return sendInteractive(client, m, makeReply('XVIDEOS COOLDOWN', ['Please wait about ' + minutes + ' minute(s) before requesting more videos in this chat.']));
        }
    } catch (error) {
        console.warn('[XVIDEOS] cooldown lookup failed:', error.message);
    }

    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});
    let sent = 0;
    const failures = [];

    try {
        const searchRes = await axios.get('https://www.xvideos.com/', {
            params: { k: query, sort: 'new' },
            headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
            timeout: 20000
        });
        const $s = cheerio.load(searchRes.data);
        const candidates = [];
        const seen = new Set();

        $s('div.thumb-block').each((_, element) => {
            const block = $s(element);
            const anchor = block.find('a[href^="/video"]').first();
            const href = anchor.attr('href');
            if (!href || seen.has(href)) return;
            seen.add(href);
            candidates.push({
                url: new URL(href, 'https://www.xvideos.com').toString(),
                title: anchor.attr('title') || anchor.text().trim(),
                duration: parseDuration(block.find('.duration').first().text())
            });
        });

        if (!candidates.length) throw new Error('No matching videos were returned by XVideos');

        for (const candidate of candidates) {
            if (sent >= requestedCount) break;
            if (candidate.duration !== null && candidate.duration >= MAX_DURATION_SECONDS) continue;

            let filePath = null;
            try {
                const videoRes = await axios.get(candidate.url, {
                    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
                    timeout: 20000
                });
                const html = videoRes.data;
                const $v = cheerio.load(html);
                const duration = pageDuration(html, $v);
                const actualDuration = duration ?? candidate.duration;
                if (actualDuration === null || actualDuration >= MAX_DURATION_SECONDS) continue;

                const highUrl = playerValue(html, 'setVideoUrlHigh');
                const lowUrl = playerValue(html, 'setVideoUrlLow');
                const title = playerValue(html, 'setVideoTitle') || candidate.title || 'XVideos';
                const mp4Url = highUrl || lowUrl;
                if (!mp4Url || !/^https?:\/\//i.test(mp4Url)) {
                    failures.push('A result did not expose a direct MP4 source');
                    continue;
                }

                filePath = await downloadVideo(mp4Url, candidate.url);
                const safeName = title.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60) || 'xvideos';
                await client.sendMessage(m.chat, {
                    video: { url: filePath },
                    mimetype: 'video/mp4',
                    fileName: safeName + '.mp4',
                    caption: makeReply('XVIDEOS', [
                        'Video ' + (sent + 1) + '/' + requestedCount,
                        title.slice(0, 100),
                        'Limit: 50 MB · Duration: under 15 minutes'
                    ])
                });
                sent++;
            } catch (error) {
                failures.push(String(error.message || error).slice(0, 100));
            } finally {
                if (filePath) await unlink(filePath).catch(() => {});
            }
        }

        if (!sent) throw new Error(failures[0] || 'No results under 15 minutes with a downloadable MP4 were found.');

        const latest = await getSettings();
        const latestCooldowns = latest.xvideosCooldowns && typeof latest.xvideosCooldowns === 'object' ? latest.xvideosCooldowns : {};
        await updateSetting('xvideosCooldowns', { ...latestCooldowns, [chatKey]: Date.now() + COOLDOWN_MS });
        await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
        if (sent < requestedCount) {
            await sendInteractive(client, m, makeReply('XVIDEOS', [
                'Sent ' + sent + ' video(s). Some results were skipped because they were over 15 minutes, unavailable, or exceeded 50 MB.',
                'This chat can request more videos after the 1-hour cooldown.'
            ]));
        }
    } catch (error) {
        await client.sendMessage(m.chat, { react: { text: sent ? '✅' : '❌', key: m.reactKey } }).catch(() => {});
        await sendInteractive(client, m, makeReply('XVIDEOS ERROR', [String(error.message || 'Request failed').slice(0, 140)]));
        if (sent > 0) {
            const latest = await getSettings().catch(() => ({}));
            const latestCooldowns = latest.xvideosCooldowns && typeof latest.xvideosCooldowns === 'object' ? latest.xvideosCooldowns : {};
            await updateSetting('xvideosCooldowns', { ...latestCooldowns, [chatKey]: Date.now() + COOLDOWN_MS }).catch(() => {});
        }
    } finally {
        activeChats.delete(chatKey);
    }
};
