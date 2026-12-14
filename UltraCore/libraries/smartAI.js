import axios from 'axios';

const AGNES_BASE_URL = 'https://apihub.agnes-ai.com/v1';
const IMAGE_MODEL = 'agnes-image-2.5-flash';
const VIDEO_MODEL = 'agnes-video-2.5-flash';

export function getAgnesApiKey() {
  return String(
    process.env.AGNES_API_KEY ||
    process.env.AGNES_APIHUB_KEY ||
    process.env.AGNES_API_TOKEN ||
    ''
  ).trim();
}

function aspectRatio(width, height) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return '1:1';
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const divisor = gcd(Math.round(width), Math.round(height));
  return `${Math.round(width) / divisor}:${Math.round(height) / divisor}`;
}

export async function generateImage(prompt, options = {}) {
  const apiKey = options.apiKey ?? getAgnesApiKey();
  if (!apiKey) throw new Error('Agnes API key is not configured (set AGNES_API_KEY).');
  if (typeof prompt !== 'string' || !prompt.trim()) throw new TypeError('An image prompt is required.');

  const width = Number(options.width || 1024);
  const height = Number(options.height || 1024);
  const client = options.client || axios;
  const response = await client.post(`${AGNES_BASE_URL}/images/generations`, {
    model: IMAGE_MODEL,
    prompt: prompt.trim(),
    size: options.size || '2K',
    ratio: options.ratio || aspectRatio(width, height),
    return_base64: true
  }, {
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    timeout: options.timeout || 120000
  });

  const item = response?.data?.data?.[0] || response?.data?.output?.[0] || response?.data;
  const encoded = item?.b64_json || item?.base64 || item?.image_base64;
  if (encoded) return Buffer.from(encoded, 'base64');

  const imageUrl = item?.url || item?.image_url;
  if (imageUrl) {
    const downloaded = await client.get(imageUrl, { responseType: 'arraybuffer', timeout: options.timeout || 120000 });
    return Buffer.from(downloaded.data);
  }
  throw new Error('Agnes image response did not contain base64 data or an image URL.');
}

export async function generateAgnesVideo(prompt, options = {}) {
  const apiKey = options.apiKey ?? getAgnesApiKey();
  if (!apiKey) return null;
  if (typeof prompt !== 'string' || !prompt.trim()) throw new TypeError('A video prompt is required.');

  const client = options.client || axios;
  const sleep = options.sleep || (ms => new Promise(resolve => setTimeout(resolve, ms)));
  const headers = { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' };
  const response = await client.post(`${AGNES_BASE_URL}/videos`, {
    model: VIDEO_MODEL,
    prompt: prompt.trim(),
    mode: 'text',
    seconds: '5',
    size: '720P',
    aspect_ratio: options.aspect_ratio || '16:9',
    n: 1
  }, { headers, timeout: options.timeout || 120000 });

  let videoUrl = response?.data?.url || response?.data?.video_url || response?.data?.data?.[0]?.url;
  const videoId = response?.data?.video_id || response?.data?.id || response?.data?.data?.[0]?.video_id;
  if (videoUrl) return videoUrl;
  if (!videoId) throw new Error('Agnes video response did not contain a video ID or URL.');

  const maxAttempts = options.maxAttempts ?? 60;
  const interval = options.pollInterval ?? 2000;
  const pollUrl = `${AGNES_BASE_URL}/agnesapi?video_id=${encodeURIComponent(videoId)}&model_name=${VIDEO_MODEL}`;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (attempt) await sleep(interval);
    const poll = await client.get(pollUrl, { headers, timeout: options.timeout || 120000 });
    const data = poll?.data?.data || poll?.data;
    const status = String(data?.status || '').toLowerCase();
    videoUrl = data?.url || data?.video_url || data?.result?.url;
    if (videoUrl && (status === 'completed' || status === 'success' || !status)) return videoUrl;
    if (['failed', 'error', 'cancelled'].includes(status)) {
      throw new Error(data?.message || 'Agnes video generation failed.');
    }
  }
  throw new Error('Agnes video generation timed out while waiting for completion.');
}

export function detectImagePrompt(message) {
  if (typeof message !== 'string') return null;
  const match = message.match(/\b(?:create|generate|make|draw)\s+(.+?\b(?:image|picture|photo|portrait|artwork|illustration)\b(?:\s+of\b)?\s+.+)$/i);
  if (!match) return null;
  return match[1].replace(/[.!?]+$/, '').trim();
}

export default { getAgnesApiKey, generateImage, generateAgnesVideo, detectImagePrompt };
