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

// Plays a short looping "loading" clip, then returns so the reply can follow.
export async function sendLoading(client, m, key, waitMs = 3000) {
    try {
        const video = fs.readFileSync(new URL(`../menu-images/${key}.mp4`, import.meta.url));
        await client.sendMessage(m.chat, { video, gifPlayback: true });
        await new Promise(resolve => setTimeout(resolve, waitMs));
        return true;
    } catch (error) {
        console.warn(`[MENU] Animation unavailable: ${key} (${error.message})`);
        return false;
    }
}
