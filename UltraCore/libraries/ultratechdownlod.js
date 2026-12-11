import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

const BASE = 'https://media.cypherx.site';
const ALLOWED_HOST = (host) => host === 'cypherx.site' || host.endsWith('.cypherx.site');

export async function cypherxSearch(platform, query, limit = 5) {
  const url = new URL('/search/' + encodeURIComponent(platform), BASE);
  url.searchParams.set('query', query);
  url.searchParams.set('limit', String(limit));
  const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(60000) });
  const data = await response.json().catch(() => null);
  if (!response.ok || data?.success === false || data?.status === 'error') {
    throw new Error(data?.message || 'Search failed (HTTP ' + response.status + ').');
  }
  const root = data?.result ?? data?.results ?? data?.data ?? data;
  const items = Array.isArray(root) ? root : (root?.items ?? root?.videos ?? root?.results ?? []);
  return items.filter(item => item && (item.url || item.webpage_url || item.video_url || item.link))
    .slice(0, limit).map(item => ({
      title: String(item.title || item.name || 'Untitled').slice(0, 120),
      url: item.url || item.webpage_url || item.video_url || item.link,
      author: String(item.author || item.channel || item.uploader || '').slice(0, 80),
      duration: item.duration || ''
    }));
}

export async function cypherxDownload(source, type = 'auto') {
  const endpoint = new URL('/download', BASE);
  endpoint.searchParams.set('url', source);
  endpoint.searchParams.set('type', type);
  const response = await fetch(endpoint, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(120000) });
  const data = await response.json().catch(() => null);
  const result = data?.result;
  if (!response.ok || data?.success !== true || !result?.download_url) {
    throw new Error(data?.message || data?.error || 'Download API failed (HTTP ' + response.status + ').');
  }
  const mediaUrl = new URL(result.download_url);
  if (mediaUrl.protocol !== 'https:' || !ALLOWED_HOST(mediaUrl.hostname)) {
    throw new Error('The API returned an untrusted media host.');
  }
  const mediaResponse = await fetch(mediaUrl, { signal: AbortSignal.timeout(180000) });
  if (!mediaResponse.ok) throw new Error('Media host returned HTTP ' + mediaResponse.status + '.');
  const contentType = (mediaResponse.headers.get('content-type') || '').split(';')[0].toLowerCase();
  if (contentType.includes('text/html') || contentType.includes('application/json')) {
    throw new Error('Media host returned a webpage, not a media file.');
  }
  const maxBytes = 80 * 1024 * 1024;
  const size = Number(mediaResponse.headers.get('content-length') || 0);
  if (size > maxBytes) throw new Error('File exceeds the 80 MB WhatsApp upload limit.');
  const chunks = [];
  let total = 0;
  for await (const chunk of mediaResponse.body) {
    const part = Buffer.from(chunk);
    total += part.length;
    if (total > maxBytes) throw new Error('File exceeds the 80 MB WhatsApp upload limit.');
    chunks.push(part);
  }
  if (!total) throw new Error('The downloaded file is empty.');
  return { buffer: Buffer.concat(chunks, total), contentType, result };
}

export function cleanFilename(value, ext) {
  const base = String(value || 'media').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'media';
  return base + ext;
}


async function inspectVideoResolution(buffer) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ultratech-xv-'));
  const inputPath = path.join(directory, 'video.mp4');
  try {
    await writeFile(inputPath, buffer);
    const stderr = await new Promise((resolve, reject) => {
      const child = spawn(ffmpegInstaller.path, [
        '-hide_banner', '-loglevel', 'info', '-i', inputPath,
        '-map', '0:v:0', '-frames:v', '1', '-f', 'null', '-'
      ], { stdio: ['ignore', 'ignore', 'pipe'] });
      let output = '';
      const timer = setTimeout(() => child.kill('SIGKILL'), 25000);
      child.stderr.setEncoding('utf8');
      child.stderr.on('data', chunk => {
        output += chunk;
        if (output.length > 256 * 1024) output = output.slice(-256 * 1024);
      });
      child.on('error', error => {
        clearTimeout(timer);
        reject(new Error('Could not inspect the downloaded video: ' + error.message));
      });
      child.on('close', code => {
        clearTimeout(timer);
        if (code !== 0) return reject(new Error('Downloaded MP4 could not be decoded or inspected.'));
        resolve(output);
      });
    });
    const videoLine = stderr.split(/\r?\n/).find(line => /Video:/i.test(line));
    const dimensions = videoLine?.match(/\b(\d{2,5})x(\d{2,5})\b/);
    if (!dimensions) throw new Error('Could not determine the downloaded video resolution.');
    const width = Number(dimensions[1]);
    const height = Number(dimensions[2]);
    return { width, height, quality: Math.round(height) + 'p' };
  } finally {
    await rm(directory, { recursive: true, force: true }).catch(() => {});
  }
}

export async function cypherxPlatformDownload(platform, source, type = 'video') {
  const sourceUrl = new URL(source);
  if (sourceUrl.protocol !== 'https:' || !['xvideos.com', 'www.xvideos.com'].includes(sourceUrl.hostname.toLowerCase())) {
    throw new Error('Only valid HTTPS XVideos links are accepted.');
  }

  const endpoint = new URL('/download/' + encodeURIComponent(platform) + '/' + encodeURIComponent(type), BASE);
  endpoint.searchParams.set('url', sourceUrl.toString());

  const response = await fetch(endpoint, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(120000)
  });
  const data = await response.json().catch(() => null);
  const result = data?.result;

  if (!response.ok || data?.success !== true || !result?.download_url) {
    throw new Error(data?.message || data?.error || 'XVideos download API failed (HTTP ' + response.status + ').');
  }

  const mediaUrl = new URL(result.download_url);
  if (mediaUrl.protocol !== 'https:' || !ALLOWED_HOST(mediaUrl.hostname)) {
    throw new Error('The API returned an untrusted media host.');
  }

  const mediaResponse = await fetch(mediaUrl, {
    headers: { Accept: 'video/mp4,application/octet-stream;q=0.9,*/*;q=0.8' },
    signal: AbortSignal.timeout(180000)
  });
  if (!mediaResponse.ok) throw new Error('Media host returned HTTP ' + mediaResponse.status + '.');

  const contentType = (mediaResponse.headers.get('content-type') || '').split(';')[0].toLowerCase();
  if (!contentType.includes('video') && !contentType.includes('octet-stream')) {
    throw new Error('The download host did not return a video file.');
  }

  const maxBytes = 80 * 1024 * 1024;
  const declaredSize = Number(mediaResponse.headers.get('content-length') || 0);
  if (declaredSize > maxBytes) throw new Error('Video exceeds the 80 MB WhatsApp upload limit.');

  const chunks = [];
  let total = 0;
  for await (const chunk of mediaResponse.body) {
    const part = Buffer.from(chunk);
    total += part.length;
    if (total > maxBytes) throw new Error('Video exceeds the 80 MB WhatsApp upload limit.');
    chunks.push(part);
  }
  if (!total) throw new Error('The downloaded video is empty.');

  const buffer = Buffer.concat(chunks, total);
  const resolution = await inspectVideoResolution(buffer);
  if (resolution.height < 360) {
    throw new Error('Only ' + resolution.quality + ' is available; minimum supported quality is 360p.');
  }

  return {
    buffer,
    contentType,
    resolution,
    result: { ...result, download_url: mediaUrl.toString() }
  };
}
