import googleTTS from 'google-tts-api';
import { sendInteractive } from '../../libraries/sendInteractive.js';

const fmt = (msg) => `╭─❏ 「 TTS」\n│ ${msg}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;

const LANG_MAP = {
    en: 'en', english: 'en',
    sw: 'sw', swahili: 'sw',
    fr: 'fr', french: 'fr',
    de: 'de', german: 'de',
    es: 'es', spanish: 'es',
    pt: 'pt', portuguese: 'pt',
    ar: 'ar', arabic: 'ar',
    hi: 'hi', hindi: 'hi',
    zh: 'zh-CN', chinese: 'zh-CN',
    ja: 'ja', japanese: 'ja',
    ko: 'ko', korean: 'ko',
    ru: 'ru', russian: 'ru',
    it: 'it', italian: 'it',
};

export default {
    name: 'tts',
    aliases: ['texttospeech', 'speak', 'voice', 'say', 'read', 'tts2', 'voiceit'],
    description: 'Convert text to speech audio. Usage: .tts text | .tts lang:sw text',
    run: async (context) => {
        const { client, m, args, prefix } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

        let rawText = args.join(' ').trim();
        if (!rawText && m.quoted?.text) rawText = m.quoted.text.trim();

        if (!rawText) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, fmt(`No text provided!\nUsage: *${prefix}tts <text>*\nWith language: *${prefix}tts lang:sw Habari*`));
        }

        let lang = 'en';
        const langMatch = rawText.match(/^lang:(\w+)\s+/i);
        if (langMatch) {
            const key = langMatch[1].toLowerCase();
            lang = LANG_MAP[key] || key;
            rawText = rawText.slice(langMatch[0].length).trim();
        }

        if (!rawText) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, fmt('Text cannot be empty after removing the language flag.'));
        }

        if (rawText.length > 500) rawText = rawText.slice(0, 500);

        // Two hosts for the same google-tts-api library: translate.google.com is
        // the existing primary (unchanged behavior on success); translate.googleapis.com
        // is a separate, genuinely different endpoint used only if the primary fails,
        // so a primary outage no longer takes the whole command down. Neither needs a key.
        const HOSTS = ['https://translate.google.com', 'https://translate.googleapis.com'];
        let audio = null;
        let lastErr = null;

        for (const host of HOSTS) {
            try {
                audio = await synthesizeViaGoogle(rawText, lang, host);
                break;
            } catch (e) {
                lastErr = e;
            }
        }

        if (!audio) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, fmt('TTS failed on both providers (translate.google.com, translate.googleapis.com): ' + (lastErr?.message || String(lastErr)).split('\n')[0]));
        }

        await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
        await client.sendMessage(m.chat, {
            audio: audio,
            mimetype: 'audio/mpeg',
            fileName: 'tts.mp3',
            ptt: false,
        }, { quoted: m });
    }
};

async function synthesizeViaGoogle(rawText, lang, host) {
    const urls = googleTTS.getAllAudioUrls(rawText, { lang, slow: false, host });
    const buffers = [];
    for (const { url } of urls) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        try {
            const res = await fetch(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                    'Referer': host + '/',
                    'Accept': '*/*',
                },
                signal: controller.signal
            });
            if (!res.ok) throw new Error(`TTS fetch failed via ${host}: ${res.status}`);
            const buf = Buffer.from(await res.arrayBuffer());
            buffers.push(buf);
        } finally {
            clearTimeout(timer);
        }
    }
    const audio = buffers.length > 1 ? Buffer.concat(buffers) : buffers[0];
    if (!audio || audio.length < 100) throw new Error(`Empty audio returned from TTS via ${host}`);
    return audio;
}
