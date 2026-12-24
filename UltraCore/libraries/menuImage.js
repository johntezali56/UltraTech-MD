import fs from 'node:fs';

const cache = new Map();

export function getMenuImage(key) {
    if (!cache.has(key)) {
        try {
            cache.set(key, fs.readFileSync(new URL(`../menu-images/${key}.jpg`, import.meta.url)));
        } catch (error) {
            console.warn(`[MENU] Image unavailable: ${key} (${error.message})`);
            return null;
        }
    }
    return cache.get(key);
}

// Sends the text as an image caption; falls back to plain text if that fails.
export async function sendWithImage(client, m, key, text) {
    const image = getMenuImage(key);
    if (image) {
        try {
            return await client.sendMessage(m.chat, { image, caption: text });
        } catch (error) {
            console.warn(`[MENU] Image send failed: ${error.message}`);
        }
    }
    return client.sendMessage(m.chat, { text });
}

// One message: looping clip with the text as its caption; still picture if that fails.
export async function sendWithClip(client, m, key, text) {
    try {
        const video = fs.readFileSync(new URL(`../menu-images/${key}.mp4`, import.meta.url));
        return await client.sendMessage(m.chat, { video, gifPlayback: true, caption: text });
    } catch (error) {
        console.warn(`[MENU] Clip send failed: ${key} (${error.message})`);
        return sendWithImage(client, m, key, text);
    }
}
