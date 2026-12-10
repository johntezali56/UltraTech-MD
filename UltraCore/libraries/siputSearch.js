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

function matchesAdultImageSource(item, site, query) {
  const config = ADULT_IMAGE_SITES[site];
  if (!config) return false;
  const page = sourcePageFrom(item);
  if (!page) return false;
  try {
    const host = new URL(page).hostname.toLowerCase();
    return host === config.host || host.endsWith('.' + config.host);
  } catch {
    return false;
  }
}

function normalizeImages(payload, query, limit = 5, options = {}) {
  const found = [];
  const seen = new Set();
  for (const item of collectObjects(payload)) {
    const image = imageFrom(item);
    if (!image || seen.has(image)) continue;
    // Adult site searches must be tied to a result page on the requested site.
    // This prevents unrelated ads/products (for example SSD listings) from
    // being sent as adult images when an image API returns mixed results.
    if (options.adultSite && !matchesAdultImageSource(item, options.adultSite, query)) continue;
    seen.add(image);
    found.push({
      image,
      title: cleanText(item.title || item.name || item.alt || item.description || item.caption || query, 100),
      page: sourcePageFrom(item)
    });
    if (found.length >= limit) break;
  }

  // Do not accept bare image URLs for adult searches: they have no verifiable
  // source page, so an unrelated thumbnail could otherwise slip into results.
  if (!options.adultSite) {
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

export async function searchSiputWeb(query, limit = 5) {
  const payload = await siputRequest('/api/s/brave', query);
  const items = normalizeWeb(payload, limit);
  if (!items.length) throw new Error('Web search returned no usable links');
  return items;
}

export async function searchAdultImageSite(site, query, limit = 4) {
  const config = ADULT_IMAGE_SITES[site];
  if (!config) throw new Error('Unknown image site');
  const searchQuery = `site:${config.host} ${query}`;
  const errors = [];
  for (const provider of ['google', 'bing']) {
    try {
      const payload = await siputRequest(IMAGE_ENDPOINTS[provider], searchQuery);\n      const items = normalizeImages(payload, searchQuery, limit, { adultSite: site });\n      if (!items.length) throw new Error('No verified images from ' + config.host);
      if (items.length) return { ...config, items, provider, mode: 'images' };
    } catch (error) {
      errors.push(error);
    }
  }

  // If an image engine blocks the site or changes its response, return searchable page links.
  try {
    const items = await searchSiputWeb(searchQuery, limit);
    if (items.length) return { ...config, items, provider: 'Brave', mode: 'links' };
  } catch (error) {
    errors.push(error);
  }
  throw new Error(errors.map(error => cleanText(error.message, 90)).filter(Boolean).join(' | ') || 'No results found');
}

export async function searchAdultVideoSite(site, query, limit = 5) {
  const config = VIDEO_SITES[site];
  if (!config) throw new Error('Unknown video site');
  const items = await searchSiputWeb(`site:${config.host} ${query}`, limit);
  return { ...config, items };
}
