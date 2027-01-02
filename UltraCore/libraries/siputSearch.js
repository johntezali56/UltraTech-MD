const API_BASE = 'https://api.siputzx.my.id';

const IMAGE_ENDPOINTS = Object.freeze({
  google: '/api/s/googleimg',
  bing: '/api/s/bimg',
  pinterest: '/api/s/pinterest'
});

const VIDEO_SITES = Object.freeze({
  redtube: { label: 'REDTUBE', host: 'redtube.com' },
  youporn: { label: 'YOUPORN', host: 'youporn.com' },
  xhamster: { label: 'XHAMSTER', host: 'xhamster.com' },
  redgifs: { label: 'REDGIFS', host: 'redgifs.com' },
  xvideos: { label: 'XVIDEOS', host: 'xvideos.com' },
  pornhub: { label: 'PORNHUB', host: 'pornhub.com' }
});

const ADULT_IMAGE_SITES = Object.freeze({
  pornpics: { label: 'PORNPICS', host: 'pornpics.com' },
  imagefap: { label: 'IMAGEFAP', host: 'imagefap.com' },
  erome: { label: 'EROME', host: 'erome.com' },
  sexcom: { label: 'SEX.COM', host: 'sex.com' }
});

const cleanText = (value, max = 180) => String(value || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const isHttpUrl = value => typeof value === 'string' && /^https?:\/\//i.test(value);

function normalizeUrl(value) {
  if (typeof value !== 'string') return '';
  let url = value.trim().replace(/^['"`]|['"`]$/g, '').replace(/\\\//g, '/')
    .replace(/&amp;/gi, '&').replace(/&#38;/g, '&');
  if (url.startsWith('//')) url = 'https:' + url;
  return isHttpUrl(url) ? url : '';
}

function isFromDomain(value, host) {
  const url = normalizeUrl(value);
  if (!url || !host) return false;
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    const expected = String(host).toLowerCase();
    return hostname === expected || hostname.endsWith('.' + expected);
  } catch {
    return false;
  }
}

function isLikelyImageUrl(url) {
  if (!isHttpUrl(url)) return false;
  return /\.(?:jpe?g|png|gif|webp|avif|bmp)(?:[?#]|$)/i.test(url) ||
    /(?:image|img|photo|media|thumbnail|thumb|cdn|upload|static)/i.test(url);
}

function collectObjects(value, out = [], depth = 0) {
  if (!value || depth > 9) return out;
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
  const directKeys = [
    'imageUrl', 'image_url', 'image', 'original', 'originalUrl', 'original_url',
    'murl', 'mediaUrl', 'media_url', 'src', 'contentUrl', 'content_url',
    'displayUrl', 'display_url', 'thumbnailUrl', 'thumbnail_url', 'thumbnail',
    'largeImage', 'large_image', 'full', 'fullUrl', 'full_url'
  ];
  for (const key of directKeys) {
    const value = item?.[key];
    const direct = normalizeUrl(value);
    if (direct) return direct;
    if (value && typeof value === 'object') {
      for (const nestedKey of ['url', 'src', 'original', 'imageUrl', 'image_url', 'contentUrl']) {
        const nested = normalizeUrl(value[nestedKey]);
        if (nested) return nested;
      }
    }
  }
  const generic = normalizeUrl(item?.url || item?.href);
  if (generic && (isLikelyImageUrl(generic) || /image|photo|thumbnail/i.test(String(item?.type || item?.mimeType || item?.kind || '')))) {
    return generic;
  }
  return '';
}

function sourcePageFrom(item) {
  const candidates = [
    item?.pageUrl, item?.page_url, item?.sourceUrl, item?.source_url,
    item?.originUrl, item?.origin_url, item?.landingPage, item?.landing_page,
    item?.hostPageUrl, item?.hostPageDisplayUrl, item?.host_page_url,
    item?.link, item?.source, item?.webpage, item?.contextUrl, item?.context_url,
    item?.url
  ];
  for (const candidate of candidates) {
    const url = normalizeUrl(typeof candidate === 'object' ? candidate.url || candidate.href : candidate);
    if (url && !isLikelyImageUrl(url)) return url;
  }
  return '';
}

function normalizeImages(payload, query, limit = 5, options = {}) {
  const siteHost = options.siteHost || '';
  const found = [];
  const seen = new Set();
  for (const item of collectObjects(payload)) {
    const image = imageFrom(item);
    const page = sourcePageFrom(item);
    if (!image || seen.has(image)) continue;
    if (siteHost && !(page ? isFromDomain(page, siteHost) : isFromDomain(image, siteHost))) continue;
    seen.add(image);
    found.push({
      image,
      title: cleanText(item.title || item.name || item.alt || item.description || item.caption || query, 100),
      page
    });
    if (found.length >= limit) break;
  }

  // Generic URL scanning cannot verify the source of a site-specific image search.
  if (!siteHost) {
  {
    const scanStrings = (value, depth = 0) => {
      if (!value || depth > 9 || found.length >= limit) return;
      if (typeof value === 'string') {
        const url = normalizeUrl(value);
        if (url && isLikelyImageUrl(url) && !seen.has(url)) {
          seen.add(url);
          found.push({ image: url, title: query, page: '' });
        }
        return;
      }
      if (Array.isArray(value)) {
        for (const item of value) scanStrings(item, depth + 1);
        return;
      }
      if (typeof value === 'object') {
        for (const [key, child] of Object.entries(value)) {
          if (/images?|photos?|thumbnails?|media|urls?/i.test(key)) scanStrings(child, depth + 1);
          else if (child && typeof child === 'object') scanStrings(child, depth + 1);
        }
      }
    };
    scanStrings(payload);
  }
  }
  return found;
}

function normalizeWeb(payload, limit = 5) {
  const found = [];
  const seen = new Set();
  for (const item of collectObjects(payload)) {
    const url = [item.url, item.link, item.href, item.resultUrl, item.result_url].map(normalizeUrl).find(Boolean);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const title = cleanText(item.title || item.name || item.heading || item.text || url, 130);
    const snippet = cleanText(item.description || item.snippet || item.content || item.summary || item.text, 220);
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
  const items = normalizeImages(payload, query, limit, { adultSite: null });
  if (!items.length) throw new Error('Provider returned no direct image URLs');
  return items;
}

export async function searchSiputWeb(query, limit = 5, options = {}) {
  const payload = await siputRequest('/api/s/brave', query);
  const candidates = normalizeWeb(payload, options.siteHost ? Math.max(limit * 5, 25) : limit);
  const items = options.siteHost
    ? candidates.filter(item => isFromDomain(item.url, options.siteHost)).slice(0, limit)
    : candidates;
  if (!items.length) throw new Error('Web search returned no usable links');
  return items;
}

async function searchPornPics(query, limit = 5) {
  const url = new URL('/', 'https://www.pornpics.com');
  url.searchParams.set('q', query);
  const response = await fetch(url, {
    headers: {
      accept: 'text/html,application/xhtml+xml',
      'user-agent': 'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36'
    },
    signal: AbortSignal.timeout(25000)
  });
  if (!response.ok) throw new Error('PornPics returned HTTP ' + response.status);

  const html = await response.text();
  if (!html || /<title>\s*404 Not Found\s*<\/title>/i.test(html)) {
    throw new Error('PornPics returned an invalid search page');
  }

  const matches = html.match(/https?:\/\/cdni\.pornpics\.com\/[^"'\s<>]+/gi) || [];
  const found = [];
  const seen = new Set();

  for (const raw of matches) {
    const image = normalizeUrl(raw);
    if (!image || !isFromDomain(image, 'pornpics.com')) continue;

    let pathname = '';
    try {
      pathname = new URL(image).pathname;
    } catch {
      continue;
    }
    if (!/\.(?:jpe?g|png|webp)$/i.test(pathname) || seen.has(image)) continue;

    seen.add(image);
    found.push({ image, title: query, page: url.href });
    if (found.length >= limit) break;
  }

  if (!found.length) throw new Error('PornPics search returned no direct image URLs');
  return found;
}

export async function searchAdultImageSite(site, query, limit = 5) {
  const config = ADULT_IMAGE_SITES[site];
  if (!config) throw new Error('Unknown image site');
  if (site === 'pornpics') {
    const items = await searchPornPics(query, limit);
    return { ...config, items, provider: 'PornPics', mode: 'images' };
  }

  const searchQuery = `site:${config.host} ${query}`;
  const errors = [];
  for (const provider of ['google', 'bing']) {
    try {
      const payload = await siputRequest(IMAGE_ENDPOINTS[provider], searchQuery);
      const items = normalizeImages(payload, searchQuery, limit, { siteHost: config.host });
      if (!items.length) throw new Error('No verified images from ' + config.host);
      if (items.length) return { ...config, items, provider, mode: 'images' };
    } catch (error) {
      errors.push(error);
    }
  }

  // If an image engine blocks the site or changes its response, return searchable page links.
  try {
    const items = await searchSiputWeb(searchQuery, limit, { siteHost: config.host });
    if (items.length) return { ...config, items, provider: 'Brave', mode: 'links' };
  } catch (error) {
    errors.push(error);
  }
  throw new Error(errors.map(error => cleanText(error.message, 90)).filter(Boolean).join(' | ') || 'No results found');
}

export async function searchAdultVideoSite(site, query, limit = 5) {
  const config = VIDEO_SITES[site];
  if (!config) throw new Error('Unknown video site');
  const items = await searchSiputWeb(`site:${config.host} ${query}`, limit, { siteHost: config.host });
  return { ...config, items };
}
