import { sendInteractive } from '../../libraries/sendInteractive.js';

// Providers tried in order. thum.io (the existing primary) is unchanged when
// it works. s.wordpress.com/mshots is a separate, keyless, widely-used free
// screenshot service used only as a fallback when the primary fails or times out.
// Previously the bot just handed WhatsApp a URL and trusted it to load; now we
// fetch and validate the image ourselves so a dead provider can actually be
// detected and the next one tried, instead of WhatsApp silently failing to render it.
async function fetchScreenshot(url) {
  const providers = [
    { name: 'image.thum.io', build: (u) => `https://image.thum.io/get/fullpage/${u}` },
    { name: 's.wordpress.com/mshots', build: (u) => `https://s.wordpress.com/mshots/v1/${encodeURIComponent(u)}?w=1280` },
  ];

  let lastErr = null;
  for (const provider of providers) {
    const shotUrl = provider.build(url);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch(shotUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
        signal: controller.signal
      });
      if (!res.ok) throw new Error(`${provider.name} returned ${res.status}`);
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.startsWith('image/')) throw new Error(`${provider.name} did not return an image (${contentType || 'unknown content-type'})`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (!buf || buf.length < 500) throw new Error(`${provider.name} returned an empty/too-small image`);
      return { buffer: buf, provider: provider.name };
    } catch (e) {
      lastErr = e;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr || new Error('All screenshot providers failed');
}

export default async (context) => {

const { client, m, text, botname } = context;
await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });



try {
let cap = `╭─❏ 「 SCREENSHOT」
│ Screenshot by ${botname}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`

if (!text) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    return sendInteractive(client, m, `╭─❏ 「 USAGE 」
│ Provide a website link to screenshot.\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`)
}

const url = /^https?:\/\//i.test(text) ? text : `https://${text}`;
const { buffer } = await fetchScreenshot(url);

await client.sendMessage(m.chat, { image: buffer, caption: cap});
await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});


} catch (error) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});

sendInteractive(client, m, `╭─❏ 「 ERROR 」
│ Screenshot failed on both providers. Probably your garbage link.\n│ ${error.message || ''}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`)

}

}
