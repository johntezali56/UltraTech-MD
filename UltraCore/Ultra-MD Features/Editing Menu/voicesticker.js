import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import { writeFile, unlink, readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { Sticker, StickerTypes } from '../../libraries/stickerlite.js';
import { sendInteractive } from '../../libraries/sendInteractive.js';

const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';

const box = (title, lines) => {
    const body = (Array.isArray(lines) ? lines : [lines]).map(l => `│ ${l}`).join('\n');
    return `╭─❏ 「 ${title} 」\n│\n${body}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;
};

const tmpPath = (ext) => join(tmpdir(), `ut_vs_${Date.now()}_${randomBytes(4).toString('hex')}.${ext}`);

const runFFmpeg = (args) => new Promise((resolve, reject) => {
    const proc = spawn(FFMPEG, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    const out = [];
    let err = '';
    proc.stdout.on('data', d => out.push(d));
    proc.stderr.on('data', d => { err += d.toString(); });
    proc.on('error', reject);
    proc.on('close', code => {
        if (code === 0) resolve(Buffer.concat(out));
        else reject(new Error(err.slice(-300) || `ffmpeg exited ${code}`));
    });
});

const unwrapMessage = (msg) => {
    let m = msg;
    while (m) {
        if (m.ephemeralMessage?.message) m = m.ephemeralMessage.message;
        else if (m.viewOnceMessage?.message) m = m.viewOnceMessage.message;
        else if (m.viewOnceMessageV2?.message) m = m.viewOnceMessageV2.message;
        else if (m.documentWithCaptionMessage?.message) m = m.documentWithCaptionMessage.message;
        else break;
    }
    return m;
};

const extractMedia = async (m) => {
    const quoted = unwrapMessage(m?.message?.extendedTextMessage?.contextInfo?.quotedMessage);
    const candidates = [
        { msg: unwrapMessage(m?.message), source: 'direct' },
        { msg: quoted, source: 'quoted' }
    ];

    const found = {
        image: null,
        video: null,
        audio: null,
        sticker: null
    };

    for (const { msg } of candidates) {
        if (!msg) continue;
        if (!found.image && msg.imageMessage) found.image = msg.imageMessage;
        if (!found.video && msg.videoMessage) found.video = msg.videoMessage;
        if (!found.audio && msg.audioMessage) found.audio = msg.audioMessage;
        if (!found.sticker && msg.stickerMessage) found.sticker = msg.stickerMessage;
    }

    const dl = async (media, type) => {
        if (!media) return null;
        const stream = await downloadContentFromMessage(media, type);
        const chunks = [];
        for await (const c of stream) chunks.push(c);
        return Buffer.concat(chunks);
    };

    return {
        imageBuf: await dl(found.image, 'image'),
        videoBuf: await dl(found.video, 'video'),
        audioBuf: await dl(found.audio, 'audio'),
        stickerBuf: await dl(found.sticker, 'sticker')
    };
};

const toWebpSticker = async (inputBuf, isAnimated = false, pack = 'UltraTech-MD', author = 'VoiceSticker') => {
    const sticker = new Sticker(inputBuf, {
        pack,
        author,
        type: isAnimated ? StickerTypes.FULL : StickerTypes.CROPPED,
        quality: isAnimated ? 65 : 85
    });
    return sticker.toBuffer();
};

const encodeVoiceNote = async (audioBuf) => {
    const inFile = tmpPath('bin');
    const outFile = tmpPath('ogg');
    try {
        await writeFile(inFile, audioBuf);
        await runFFmpeg([
            '-y', '-i', inFile,
            '-vn', '-c:a', 'libopus', '-b:a', '48k',
            '-t', '15', outFile
        ]);
        return await readFile(outFile);
    } finally {
        await Promise.allSettled([unlink(inFile), unlink(outFile)]);
    }
};

const stripStickerSoundToWebp = async (buf) => {
    const inFile = tmpPath('webp');
    const outFile = tmpPath('clean.webp');
    try {
        await writeFile(inFile, buf);
        await runFFmpeg([
            '-y', '-i', inFile,
            '-map_metadata', '-1',
            '-c:v', 'libwebp',
            '-lossless', '0',
            '-q:v', '80',
            outFile
        ]);
        return await readFile(outFile);
    } finally {
        await Promise.allSettled([unlink(inFile), unlink(outFile)]);
    }
};

export default {
    name: 'voicesticker',
    aliases: ['s', 'rs', 'vs', 'unsticker'],
    description: 'Create a voice sticker (.s) or remove sound from a sticker (.rs)',
    run: async (context) => {
        const { client, m, prefix = '.', command = '' } = context;
        const cmd = (command || '').toLowerCase();
        const isRemoveSound = cmd === 'rs' || cmd === 'unsticker';

        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

        try {
            const { imageBuf, videoBuf, audioBuf, stickerBuf } = await extractMedia(m);

            if (isRemoveSound) {
                const source = stickerBuf || videoBuf || imageBuf;
                if (!source) {
                    await client.sendMessage(m.chat, {
                        text: box('REMOVE SOUND', [
                            'Reply to a sticker or media to strip sound.',
                            `Usage: ${prefix}rs`
                        ])
                    });
                    return;
                }

                const cleanWebp = stickerBuf
                    ? await stripStickerSoundToWebp(stickerBuf)
                    : await toWebpSticker(source, Boolean(videoBuf));

                await client.sendMessage(m.chat, { sticker: cleanWebp }, { quoted: m });
                await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
                return;
            }

            const visualSource = imageBuf || videoBuf || stickerBuf;
            if (!visualSource && !audioBuf) {
                await client.sendMessage(m.chat, {
                    text: box('VOICE STICKER', [
                        'Reply to an image/video/sticker (and/or audio/voice note).',
                        `Usage: ${prefix}s`
                    ])
                });
                return;
            }

            const webpBuf = stickerBuf
                ? await stripStickerSoundToWebp(stickerBuf)
                : await toWebpSticker(visualSource || audioBuf, Boolean(videoBuf));

            await client.sendMessage(m.chat, { sticker: webpBuf }, { quoted: m });

            if (audioBuf || videoBuf) {
                const voiceNote = await encodeVoiceNote(audioBuf || videoBuf);
                await client.sendMessage(m.chat, {
                    audio: voiceNote,
                    mimetype: 'audio/ogg; codecs=opus',
                    ptt: true
                }, { quoted: m });
            } else {
                await sendInteractive(client, m, box('VOICE STICKER', [
                    'Sticker created.',
                    'Tip: reply to a voice note or audio clip with .s to pair sound.'
                ]));
            }

            await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
        } catch (err) {
            await client.sendMessage(m.chat, {
                text: box('VOICE STICKER', `Failed: ${err?.message || 'unknown error'}`)
            });
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } });
        }
    }
};