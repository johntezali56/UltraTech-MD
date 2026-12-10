const API_BASE = 'https://api.siputzx.my.id';

const IMAGE_ENDPOINTS = Object.freeze({
  google: '/api/s/googleimg',
  bing: '/api/s/bimg',
  pinterest: '/api/s/pinterest'
});

const VIDEO_SITES = Object.freeze({
  redtube: { label: 'REDTUBE', host: 'redtube.com' },
  youporn: { label: 'YOUPORN', host: 'youporn.com' },
  xhamster: { label: 'XHAMSTER', host: 'xhamster.com' }
});

const ADULT_IMAGE_SITES = Object.freeze({
  pornpics: { label: 'PORNPICS', host: 'pornpics.com' },
  imagefap: { label: 'IMAGEFAP', host: 'imagefap.com' },
  erome: { label: 'EROME', host: 'erome.com' },
  sexcom: { label: 'SEX.COM', host: 'sex.com' },
  redgifs: { label: 'REDDGIFS', host: 'redgifs.com' },
  pornhub: { label: 'PORNHUB', host: 'pornhub.com' }
});

const cleanText = (value, max = 180) => String(value || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const isHttpUrl = value => typeof value === 'string' && /^https?:\/\//i.test(value);

function collectObjects(value, out = [], depth = 0) {
  if (!value || depth > 7) return out;
  if (Array.isArray(value)) {
    for (const item of value) collectObjects(item, out, depth + 1);
    return out;
  }
  if (typeof value !== 'object') return out;
  out.push(value);
  for (const child of Object.values(value)) {
    if (child && typeof child === 'object') collectObjects(child, out, depth + 1);
  }
  return out;
}

function imageFrom(item) {
  const candidates = [
    item.imageUrl, item.image_url, item.image, item.original, item.originalUrl,
    item.original_url, item.murl, item.mediaUrl, item.media_url, item.src,
    item.thumbnailUrl, item.thumbnail_url, item.thumbnail, item.url
  ];
  for (const value of candidates) {
    if (typeof value === 'string' && isHttpUrl(value)) return value;
    if (value && typeof value === 'object') {
      for (const nested of [value.url, value.src, value.original, value.image]) {
        if (isHttpUrl(nested)) return nested;
      }
    }
  }
  return '';
}

function normalizeImages(payload, query, limit = 5) {
  const found = [];
  const seen = new Set();
  for (const item of collectObjects(payload)) {
    const image = imageFrom(item);
    if (!image || seen.has(image)) continue;
    seen.add(image);
    found.push({
      image,
      title: cleanText(item.title || item.name || item.alt || item.description || query, 100),
      page: isHttpUrl(item.pageUrl) ? item.pageUrl : (isHttpUrl(item.link) ? item.link : '')
    });
    if (found.length >= limit) break;
  }
  return found;
}

function normalizeWeb(payload, limit = 5) {
  const found = [];
  const seen = new Set();
  for (const item of collectObjects(payload)) {
    const url = [item.url, item.link, item.href].find(isHttpUrl);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const title = cleanText(item.title || item.name || item.heading || url, 130);
    const snippet = cleanText(item.description || item.snippet || item.content || item.summary, 220);
    found.push({ title, url, snippet });
    if (found.length >= limit) break;
  }
  return found;
}

async function siputRequest(path, query, extra = {}) {
  const url = new URL(path, API_BASE);
  url.searchParams.set('query', query);
  for (const [key, value] of Object.entries(extra)) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
  }
  const response = await fetch(url, {
    headers: { accept: 'application/json', 'user-agent': 'UltraTech-MD/1.4' },
    signal: AbortSignal.timeout(25000)
  });
  if (!response.ok) throw new Error(`SiputZX returned HTTP ${response.status}`);
  const payload = await response.json();
  if (payload?.success === false || payload?.status === false) {
    throw new Error(cleanText(payload.message || payload.error || 'Search provider rejected the request'));
  }
  return payload;
}

export async function searchSiputImages(provider, query, limit = 5) {
  const path = IMAGE_ENDPOINTS[provider];
  if (!path) throw new Error('Unknown image provider');
  const payload = await siputRequest(path, query, provider === 'pinterest' ? { type: 'image' } : {});
  const items = normalizeImages(payload, query, limit);
  if (!items.length) throw new Error('The image API returned no usable image URLs');
  return items;
}

export async function searchSiputWeb(query, limit = 5) {
  const payload = await siputRequest('/api/s/brave', query);
  const items = normalizeWeb(payload, limit);
  if (!items.length) throw new Error('Brave search returned no usable links');
  return items;
}

export async function searchAdultImageSite(site, query, limit = 4) {
  const config = ADULT_IMAGE_SITES[site];
  if (!config) throw new Error('Unknown image site');
  const searchQuery = `site:${config.host} ${query}`;
  const providers = ['google', 'bing'];
  let lastError;
  for (const provider of providers) {
    try {
      const items = await searchSiputImages(provider, searchQuery, limit);
      if (items.length) return { ...config, items, provider };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error('No image results found');
}

export async function searchAdultVideoSite(site, query, limit = 5) {
  const config = VIDEO_SITES[site];
  if (!config) throw new Error('Unknown video site');
  const items = await searchSiputWeb(`site:${config.host} ${query}`, limit);
  return { ...config, items };
}
