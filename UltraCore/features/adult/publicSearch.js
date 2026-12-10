import { sendInteractive } from '../../libraries/sendInteractive.js';
import { searchSiputImages, searchAdultImageSite, searchAdultVideoSite } from '../../libraries/siputSearch.js';

const BRAND = '> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃';
const frame = (title, lines) => `╭─❏ 「 ${title} 」\n${lines.map(line => `│ ${line}`).join('\n')}\n╰───────────────\n${BRAND}`;

async function runImage(context, provider, title) {
  const { client, m, text = '' } = context;
  const query = String(text).trim().slice(0, 140);
  if (!query) return sendInteractive(client, m, frame(title, ['Enter a search phrase.', `Example: .${provider} nature`]));
  await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});
  try {
    const items = await searchSiputImages(provider, query, 5);
    let sent = 0;
    for (const [index, item] of items.entries()) {
      try {
        await client.sendMessage(m.chat, {
          image: { url: item.image },
          caption: frame(title, [`${index + 1}/${items.length} · ${item.title || query}`])
        });
        sent++;
      } catch (error) {
        console.warn(`[${title}] image skipped:`, error.message);
      }
    }
    if (!sent) throw new Error('Results were found, but WhatsApp could not load the image URLs');
    await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
  } catch (error) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    await sendInteractive(client, m, frame(title, [`Search failed: ${String(error.message || error).slice(0, 150)}`]));
  }
}

async function runAdultImages(context, site) {
  const { client, m, text = '' } = context;
  const rawQuery = String(text).trim().slice(0, 140);
  const countMatch = rawQuery.match(/(?:^|\s)(\d{1,2})$/);
  const limit = countMatch ? Math.min(10, Math.max(1, Number(countMatch[1]))) : 1;
  const query = countMatch ? rawQuery.slice(0, countMatch.index).trim() : rawQuery;
  if (!query) return sendInteractive(client, m, frame(site.toUpperCase(), ['Enter a search phrase.', `Example: .${site} search term 10`]));
  await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});
  try {
    const result = await searchAdultImageSite(site, query, limit);
    if (result.mode === 'links') {
      const lines = result.items.map((item, i) => `${i + 1}. ${item.title}\n${item.url}`);
      await sendInteractive(client, m, frame(result.label, ['Image results were blocked by the image provider.', ...lines]));
    } else {
      const imageCount = result.items.length;
      if (!imageCount) throw new Error('No images were found for that search');
      await sendInteractive(client, m, frame(result.label, [`Downloading ${imageCount} image(s)...`]));
      let sent = 0;
      for (const [index, item] of result.items.entries()) {
        try {
          await client.sendMessage(m.chat, {
            image: { url: item.image },
            caption: frame(result.label, [`${index + 1}/${imageCount}`])
          });
          sent++;
        } catch (error) {
          console.warn(`[${site}] image skipped:`, error.message);
        }
      }
      if (!sent) throw new Error('Search results were found, but their image URLs could not be delivered');
    }
    await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
  } catch (error) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    await sendInteractive(client, m, frame(site.toUpperCase(), [`Search failed: ${String(error.message || error).slice(0, 150)}`]));
  }
}

async function runVideoSearch(context, site) {
  const { client, m, text = '' } = context;
  const query = String(text).trim().slice(0, 120);
  if (!query) return sendInteractive(client, m, frame(site.toUpperCase(), ['Enter a search phrase.', `Example: .${site} search term`]));
  await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});
  try {
    const result = await searchAdultVideoSite(site, query, 5);
    const lines = result.items.map((item, i) => `${i + 1}. ${item.title}\n${item.url}`);
    await sendInteractive(client, m, frame(result.label, lines));
    await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
  } catch (error) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    await sendInteractive(client, m, frame(site.toUpperCase(), [`Search failed: ${String(error.message || error).slice(0, 150)}`]));
  }
}

const commands = [
  { name: 'googleimg', aliases: ['gimg'], description: 'Search and send Google Images results', run: c => runImage(c, 'google', 'GOOGLE IMAGES') },
  { name: 'bingimg', aliases: ['bimg'], description: 'Search and send Bing Images results', run: c => runImage(c, 'bing', 'BING IMAGES') },
  { name: 'pinsearch', aliases: ['pinterestsearch'], description: 'Search Pinterest images', run: c => runImage(c, 'pinterest', 'PINTEREST') },
  { name: 'pornpics', description: 'Search PornPics image results (18+)', run: c => runAdultImages(c, 'pornpics') },
  { name: 'imagefap', description: 'Search ImageFap image results (18+)', run: c => runAdultImages(c, 'imagefap') },
  { name: 'erome', description: 'Search Erome image results (18+)', run: c => runAdultImages(c, 'erome') },
  { name: 'sexcom', description: 'Search Sex.com image results (18+)', run: c => runAdultImages(c, 'sexcom') },
  { name: 'redgifs', description: 'Search RedGIFs video pages (returns links)', run: c => runVideoSearch(c, 'redgifs') },
  { name: 'pornhub', description: 'Search Pornhub video pages (returns links)', run: c => runVideoSearch(c, 'pornhub') },
  { name: 'redtube', description: 'Search RedTube video pages (returns links)', run: c => runVideoSearch(c, 'redtube') },
  { name: 'youporn', description: 'Search YouPorn video pages (returns links)', run: c => runVideoSearch(c, 'youporn') },
  { name: 'xhamster', description: 'Search xHamster video pages (returns links)', run: c => runVideoSearch(c, 'xhamster') }
];

export default commands;
