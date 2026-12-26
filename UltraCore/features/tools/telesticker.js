import fetch from 'node-fetch';
import { Sticker, StickerTypes } from 'wa-sticker-formatter';
import { promises as fs } from 'fs';
import path from 'path';
import { sendInteractive } from '../../libraries/sendInteractive.js';

// ==========================================
// PUT YOUR TELEGRAM BOT TOKEN BELOW
// ==========================================
const TELEGRAM_BOT_TOKEN = '7827544400:AAFqV2mAMExEW3Tt4azU0hBF64tgaGc0J5g';

export default async (context) => {
    const { client, m, text, prefix, packname, author } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

    try {
        if (!TELEGRAM_BOT_TOKEN || TELEGRAM_BOT_TOKEN === 'PUT_YOUR_TELEGRAM_BOT_TOKEN_HERE') {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, `╭─❏ 「 Tᴇʟᴇɢʀᴀᴍ Sᴛɪᴄᴋᴇʀ」
│ Telegram Bot Token is missing!
│ Please configure it in the plugin file.
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }

        if (!text) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, `╭─❏ 「 Tᴇʟᴇɢʀᴀᴍ Sᴛɪᴄᴋᴇʀ」
│ Give me a Telegram sticker pack name or link!
│ 
│ Example: ${prefix}ts itzel39
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }

        let packName = text.trim();
        if (packName.includes('t.me/addstickers/')) {
            const match = packName.match(/t\.me\/addstickers\/([a-zA-Z0-9_]+)/);
            if (match) packName = match[1];
        }

        // 1. Fetch the sticker set details directly from Telegram Bot API
        const setUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getStickerSet?name=${encodeURIComponent(packName)}`;
        const setResponse = await fetch(setUrl);
        const setData = await setResponse.json();

        if (!setData.ok || !setData.result?.stickers || setData.result.stickers.length === 0) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, `╭─❏ 「 Tᴇʟᴇɢʀᴀᴍ Sᴛɪᴄᴋᴇʀ」
│ That sticker pack doesn't exist or
│ your internet is worse than your face.
│ 
│ Pack: ${packName}
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
        }

        const stickers = setData.result.stickers;
        const packTitle = setData.result.title || packName;
        const stickerPack = packname || 'Telegram Sticker';
        const stickerAuthor = author || '𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃';

        await client.sendMessage(m.chat, { react: { text: '🔃', key: m.reactKey } });
        await sendInteractive(client, m, `╭─❏ 「 Tᴇʟᴇɢʀᴀᴍ Sᴛɪᴄᴋᴇʀ」
│ Pack: ${packTitle}
│ Total: ${stickers.length} stickers
│ Converting to WhatsApp stickers...
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);

        let sentCount = 0;
        let failedCount = 0;
        let tgsSkipped = 0;

        for (let i = 0; i < stickers.length; i++) {
            let tempFile = null;
            try {
                const sticker = stickers[i];
                // Skip animated Lottie (.tgs) stickers
                if (sticker.is_animated) {
                    tgsSkipped++;
                    continue;
                }
                // 2. Get the file_path for the specific sticker using its file_id
                const fileInfoUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getFile?file_id=${sticker.file_id}`;
                const fileInfoRes = await fetch(fileInfoUrl);
                const fileInfoData = await fileInfoRes.json();

                if (!fileInfoData.ok || !fileInfoData.result?.file_path) {
                    throw new Error('Failed to resolve Telegram file path');
                }
                const filePath = fileInfoData.result.file_path;
                const downloadUrl = `https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${filePath}`;
                const isVideo = sticker.is_video || filePath.endsWith('.webm');
                const ext = isVideo ? 'webm' : 'webp';
                tempFile = path.join('/tmp', `ts-${Date.now()}-${i}.${ext}`);

                // 3. Download the sticker file from Telegram servers
                const stickerResponse = await fetch(downloadUrl);
                if (!stickerResponse.ok) throw new Error(`Download failed: ${stickerResponse.status}`);

                const stickerBuffer = Buffer.from(await stickerResponse.arrayBuffer());
                await fs.writeFile(tempFile, stickerBuffer);

                // 4. Convert to WhatsApp Sticker
                const waSticker = new Sticker(tempFile, {
                    pack: stickerPack,
                    author: stickerAuthor,
                    type: isVideo ? StickerTypes.CROPPED : StickerTypes.FULL,
                    categories: sticker.emoji ? [sticker.emoji] : ['🤔'],
                    quality: 50
                });

                const stickerBufferFinal = await waSticker.toBuffer();
                await client.sendMessage(m.chat, { sticker: stickerBufferFinal });
                sentCount++;

                // Prevent WhatsApp rate-limiting
                if ((i + 1) % 3 === 0) await new Promise(r => setTimeout(r, 800));

            } catch {
                failedCount++;
            } finally {
                if (tempFile) await fs.unlink(tempFile).catch(() => {});
            }
        }

        await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });

        const extraNote = tgsSkipped > 0 ? `\n│ Skipped ${tgsSkipped} .tgs (Lottie, unsupported)` : '';
        await sendInteractive(client, m, `╭─❏ 「 Tᴇʟᴇɢʀᴀᴍ Sᴛɪᴄᴋᴇʀ」
│ Success: ${sentCount} stickers
│ Failed: ${failedCount} stickers${extraNote}
│ Pack: ${packTitle}
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);

    } catch (error) {
    console.error('[TELEGRAM STICKER ERROR]', error);

    await client.sendMessage(m.chat, {
        react: { text: '❌', key: m.reactKey }
    }).catch(() => {});

    await sendInteractive(client, m, `╭─❏ 「 Eʀʀᴏʀ」
│ Telegram sticker download failed!
│ Reason: ${error.message}
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
}
};
