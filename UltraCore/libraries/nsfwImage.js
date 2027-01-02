import fetch from 'node-fetch';

const isHttpUrl = value => typeof value === 'string' && /^https?:\/\//i.test(value.trim());

function extractImageUrl(payload) {
  const candidates = [
    payload?.message, payload?.url, payload?.image, payload?.imageUrl, payload?.image_url,
    payload?.data?.url, payload?.data?.image, payload?.data?.message,
    payload?.result?.url, payload?.result?.image, payload?.result?.message
  ];
  return candidates.find(isHttpUrl)?.trim() || '';
}

export async function fetchRandomNsfwImage(types) {
  const errors = [];
  for (const type of types) {
    try {
      const response = await fetch(`https://nekobot.xyz/api/image?type=${encodeURIComponent(type)}`, {
        headers: { accept: 'application/json', 'user-agent': 'UltraTech-MD/1.4' },
        timeout: 20000
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      const image = extractImageUrl(payload);
      if (image && payload?.success !== false) return { image, type };
      throw new Error(String(payload?.message || payload?.error || 'Provider returned no image URL').slice(0, 100));
    } catch (error) {
      errors.push(`${type}: ${error.message || error}`);
    }
  }
  throw new Error(errors.join(' | ') || 'No NSFW image provider returned a result');
}
