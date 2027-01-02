import axios from 'axios';
import * as cheerio from 'cheerio';
import { sendInteractive } from '../../libraries/sendInteractive.js';

export default async (context) => {
  const { client, m, text } = context;
  await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

  const raw = (text || (m.quoted && (m.quoted.text || m.quoted.caption)) || '').trim();

  if (!raw) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    return sendInteractive(client, m, `╭─❏ 「 WALLPAPER 」
│ You forgot the query.\n│ Try: .wallpaper anime girl, 5\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
  }

  let query, count;
  const commaIdx = raw.lastIndexOf(',');
  if (commaIdx !== -1) {
    const possibleCount = raw.slice(commaIdx + 1).trim();
    const parsed = parseInt(possibleCount);
    if (!isNaN(parsed)) {
      query = raw.slice(0, commaIdx).trim();
      count = parsed;
    } else {
      query = raw.trim();
      count = 5;
    }
  } else {
    query = raw.trim();
    count = 5;
  }

  if (count > 20) count = 20;
  if (count < 1) count = 1;

  try {
    let results = [];
    let providerError = null;
    try {
      results = await fetchWallpapers(query);
    } catch (e) {
      providerError = e;
      results = [];
    }

    // Fallback: uhdpaper.com is a scraped HTML source with no uptime guarantee.
    // Wallhaven's public search API needs no key and is a genuinely separate
    // provider, so we only fall back to it when the primary gave nothing.
    if (results.length === 0) {
      try {
        results = await fetchWallpapersWallhaven(query);
      } catch (e) {
        if (!providerError) providerError = e;
      }
    }

    if (results.length === 0) {
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } });
      return sendInteractive(client, m, `╭─❏ 「 WALLPAPER 」
│ No wallpapers found for "${query}" (tried uhdpaper.com and wallhaven.cc).\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
    }

    const toSend = results.slice(0, count);

    for (let i = 0; i < toSend.length; i++) {
      const wp = toSend[i];
      const caption = `╭─❏ 「 WALLPAPER ${i + 1}/${toSend.length}」
` +
                      `│ Title: ${wp.title || 'Untitled'}\n` +
                      `│ Resolution: ${wp.resolution || 'Unknown'}\n` +
                      `│ Desc: ${wp.description || 'No description'}\n` +
                      `│ Link: ${wp.link || 'N/A'}\n` +
                      `╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;

      await client.sendMessage(m.chat, {
        image: { url: wp.image },
        caption });

      if (i < toSend.length - 1) await new Promise(res => setTimeout(res, 1500));
    }

    await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
  } catch (err) {
    console.error('Wallpaper error:', err);
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } });
    sendInteractive(client, m, `╭─❏ 「 WALLPAPER ERROR」
│ Failed to fetch wallpapers. Site's probably dead.\n│ ${err.message}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
  }
};

async function fetchWallpapers(query) {
  const searchUrl = `https://www.uhdpaper.com/search?q=${encodeURIComponent(query)}&by-date=true`;

  const { data } = await axios.get(searchUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36"
    },
    timeout: 15000
  });

  const $ = cheerio.load(data);
  const results = [];

  $('.post-outer').each((_, el) => {
    const title = $(el).find('h2').text().trim() || null;
    const resolution = $(el).find('b').text().trim() || null;
    let image = $(el).find('img').attr('data-src') || $(el).find('img').attr('src');
    if (image && image.startsWith('//')) image = 'https:' + image;
    const description = $(el).find('p').text().trim() || null;
    const link = $(el).find('a').attr('href');
    if (image) {
      results.push({ title, resolution, image, description, source: 'uhdpaper.com', link: link ? 'https://www.uhdpaper.com' + link : null });
    }
  });

  return results;
}

// Fallback provider: Wallhaven's public search API. No API key is required
// for the default (SFW-only) search tier used here, so nothing secret is
// sent or can leak.
async function fetchWallpapersWallhaven(query) {
  const searchUrl = `https://wallhaven.cc/api/v1/search?q=${encodeURIComponent(query)}&sorting=relevance&purity=100&categories=111`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  let json;
  try {
    const res = await fetch(searchUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`Wallhaven fetch failed: ${res.status}`);
    json = await res.json();
  } finally {
    clearTimeout(timer);
  }

  const items = Array.isArray(json?.data) ? json.data : [];
  return items.map(w => ({
    title: w.id ? `Wallhaven #${w.id}` : 'Untitled',
    resolution: w.resolution || null,
    image: w.path || w.thumbs?.original || null,
    description: (w.category && w.purity) ? `${w.category} / ${w.purity}` : null,
    source: 'wallhaven.cc',
    link: w.url || null
  })).filter(w => w.image);
}
