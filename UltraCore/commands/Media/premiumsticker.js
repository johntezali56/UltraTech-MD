import sharp from 'sharp';
import AdmZip from 'adm-zip';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';

// Premium sticker conversion engine and WhatsApp command are kept together here.
const MAX_FRAMES = 40;
const FPS = 30;
const MAX_WAS_BYTES = 450 * 1024;

async function extractFrames(buffer, maxDim = 512) {
  const meta = await sharp(buffer, { animated: true }).metadata();
  const pages = Math.max(1, meta.pages || 1);
  const delays = Array.isArray(meta.delay) && meta.delay.length ? meta.delay : [100];
  const sourceWidth = meta.width || 512;
  const sourceHeight = meta.pageHeight || meta.height || 512;

  // Use one aspect-ratio-correct canvas size for both the PNGs and Lottie assets.
  const scale = Math.min(1, maxDim / sourceWidth, maxDim / sourceHeight);
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));

  const frames = [];
  const step = pages > MAX_FRAMES ? Math.ceil(pages / MAX_FRAMES) : 1;

  for (let i = 0; i < pages; i += step) {
    const png = await sharp(buffer, { page: i })
      .resize({ width, height, fit: 'fill', withoutEnlargement: true })
      .png({ compressionLevel: 9, palette: true, quality: 90 })
      .toBuffer();

    let delayMs = 0;
    for (let j = i; j < Math.min(i + step, pages); j++) {
      delayMs += delays[j] || delays[delays.length - 1] || 100;
    }
    frames.push({ png, delayMs: Math.max(delayMs, 40) });
  }

  const deduped = [];
  for (const frame of frames) {
    const last = deduped[deduped.length - 1];
    if (last && last.png.equals(frame.png)) {
      last.delayMs += frame.delayMs;
    } else {
      deduped.push(frame);
    }
  }

  return { frames: deduped, width, height };
}

function buildLottie(frames, width, height) {
  const assets = [];
  const layers = [];
  let cursor = 0;

  frames.forEach((frame, idx) => {
    const id = `img_${idx}`;
    assets.push({
      id,
      w: width,
      h: height,
      u: '',
      p: `data:image/png;base64,${frame.png.toString('base64')}`,
      e: 1
    });

    const dur = Math.max(1, Math.round((frame.delayMs / 1000) * FPS));
    layers.push({
      ddd: 0,
      ind: idx + 1,
      ty: 2,
      nm: `frame_${idx}`,
      refId: id,
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [width / 2, height / 2, 0] },
        a: { a: 0, k: [width / 2, height / 2, 0] },
        s: { a: 0, k: [100, 100, 100] }
      },
      ao: 0,
      ip: cursor,
      op: cursor + dur,
      st: 0,
      bm: 0
    });
    cursor += dur;
  });

  if (frames.length === 1) {
    layers[0].op = FPS;
    cursor = FPS;
  }

  return {
    v: '5.12.1',
    fr: FPS,
    ip: 0,
    op: cursor,
    w: width,
    h: height,
    nm: 'sticker',
    ddd: 0,
    assets,
    layers,
    markers: [
      { tm: 0, cm: '', dr: 0 },
      { tm: cursor, cm: '', dr: 0 }
    ],
    props: {}
  };
}

export function readStickerExif(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') return null;

  const text = buffer.toString('utf8');
  const start = text.indexOf('{"sticker-pack-id"');
  if (start === -1) return null;

  let depth = 0;
  let inStr = false;
  let esc = false;

  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }

    if (ch === '"') {
      inStr = true;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }

  return null;
}

function slugPackId(value) {
  const slug = String(value || '')
    .replace(/[^A-Za-z0-9]+/g, '')
    .slice(0, 32);
  return slug || 'UltraTech-MD';
}

function buildOverriddenMetadata(sourceMeta) {
  const meta = sourceMeta || {};
  return {
    'sticker-pack-id': slugPackId(meta['sticker-pack-name'] || 'UltraTech-MD'),
    'accessibility-text': 'Premium sticker',
    'emojis': Array.isArray(meta.emojis) ? meta.emojis : [],
    'is-first-party-sticker': 0,
    'premium': 1
  };
}

export async function stickerToPremiumWas(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new TypeError('Sticker input must be a non-empty Buffer.');
  }

  const sourceMeta = readStickerExif(buffer);
  const metadata = buildOverriddenMetadata(sourceMeta);
  let { frames, width, height } = await extractFrames(buffer);

  if (!frames.length) {
    throw new Error('No frames found in sticker.');
  }

  let was = buildWas(frames, width, height, metadata);

  if (was.length > MAX_WAS_BYTES) {
    ({ frames, width, height } = await extractFrames(buffer, 384));
    was = buildWas(frames, width, height, metadata);
  }

  if (was.length > MAX_WAS_BYTES) {
    ({ frames, width, height } = await extractFrames(buffer, 256));
    was = buildWas(frames, width, height, metadata);
  }

  if (was.length > MAX_WAS_BYTES) {
    throw new Error('Converted sticker is still larger than the 450 KB limit. Try a shorter or simpler animation.');
  }

  return {
    was,
    width,
    height,
    frameCount: frames.length,
    metadata,
    accessibilityText: metadata['accessibility-text'],
    emojis: metadata.emojis
  };
}

function buildWas(frames, width, height, metadata) {
  const lottie = buildLottie(frames, width, height);
  const lottieJson = Buffer.from(JSON.stringify(lottie), 'utf8');

  const zip = new AdmZip();
  zip.addFile('animation/animation.json', lottieJson);
  zip.addFile('animation/animation_secondary.json', lottieJson);
  zip.addFile(
    'animation/animation.json.overridden_metadata',
    Buffer.from(JSON.stringify(metadata || {}), 'utf8')
  );

  return zip.toBuffer();
}

const _fmt = (msg) => `╭─❏ 「 PREMIUM STICKER 」\n│ ${msg}\n╰───────────────\n> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`;

function _unwrap(msg) {
  let cur = msg;
  for (let i = 0; i < 5 && cur && typeof cur === 'object'; i++) {
    const inner = cur.ephemeralMessage?.message || cur.viewOnceMessage?.message || cur.viewOnceMessageV2?.message || cur.viewOnceMessageV2Extension?.message || cur.futureProofMessage?.message;
    if (!inner) break;
    cur = inner;
  }
  return cur;
}

async function _collect(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

export default {
  name: 'premiumsticker',
  aliases: ['premsticker', 'premiumstk', 'premstk', 'topremium'],
  description: 'Converts a sticker into a premium sticker.',
  run: async (context) => {
    const { client, m, prefix } = context;

    try {
      await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

      const rootMsg = _unwrap(m.message || {});
      const quoted = _unwrap(rootMsg?.extendedTextMessage?.contextInfo?.quotedMessage
        || rootMsg?.imageMessage?.contextInfo?.quotedMessage
        || rootMsg?.videoMessage?.contextInfo?.quotedMessage
        || rootMsg?.stickerMessage?.contextInfo?.quotedMessage
        || m.quoted?.message
        || null);

      let stickerMsg = rootMsg?.stickerMessage || quoted?.stickerMessage || null;
      let fromQuoted = !!quoted?.stickerMessage && !rootMsg?.stickerMessage;

      if (!stickerMsg && m.quoted?.mtype === 'stickerMessage') {
        stickerMsg = m.quoted.msg || m.quoted.message?.stickerMessage || m.quoted;
        fromQuoted = true;
      }

      if (!stickerMsg) {
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } });
        return client.sendMessage(m.chat, {
          text: _fmt(`Reply to a sticker with ${prefix}premiumsticker\n│ to convert it into a premium sticker.`)
        });
      }

      if (stickerMsg.premium === 1 || stickerMsg.isLottie) {
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } });
        return client.sendMessage(m.chat, {
          text: _fmt('That sticker is already premium.')
        });
      }

      let buffer = null;
      try {
        buffer = await _collect(await downloadContentFromMessage(stickerMsg, 'sticker'));
      } catch {}
      if ((!buffer || !buffer.length)) {
        const fallback = fromQuoted ? m.quoted?.download : m.download;
        if (typeof fallback === 'function') {
          try {
            const out = await fallback.call(fromQuoted ? m.quoted : m);
            buffer = Buffer.isBuffer(out) ? out : await _collect(out);
          } catch {}
        }
      }
      if (!buffer || !buffer.length) {
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } });
        return client.sendMessage(m.chat, { text: _fmt('Failed to download the sticker.') });
      }

      let converted;
      try {
        converted = await stickerToPremiumWas(buffer);
      } catch (e) {
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } });
        return client.sendMessage(m.chat, { text: _fmt('Failed to convert the sticker: ' + e.message) });
      }

      await client.sendMessage(m.chat, {
        sticker: converted.was,
        mimetype: 'application/was',
        isLottie: true,
        premium: 1,
        isAnimated: true,
        width: converted.width,
        height: converted.height,
        accessibilityLabel: converted.accessibilityText || 'Premium sticker'
      });

      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
    } catch (error) {
      console.error('PremiumSticker Error:', error);
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } });
      await client.sendMessage(m.chat, { text: _fmt('Error: ' + error.message) });
    }
  }
};
