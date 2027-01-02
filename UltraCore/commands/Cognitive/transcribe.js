import axios from 'axios';
import FormData from 'form-data';
import crypto from 'crypto';
import { sendInteractive } from '../../libraries/sendInteractive.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const TALKNOTES_URL = 'https://api.talknotes.io/tools/converter';
const TALKNOTES_SECRET = 'w0erw90wr3rnhwoi3rwe98sdfihqio432033we8rhoeiw';

export default async (context) => {
  const { client, m } = context;
  const mediaMessage = m.quoted || m;
  const mime = (mediaMessage.msg || mediaMessage).mimetype || '';

  await react(client, m, '⌛');

  if (!/audio|video/i.test(mime)) {
    await react(client, m, '❌');
    return sendInteractive(client, m, `╭─❏ 「 Eʀʀᴏʀ」
│ Send or reply to an audio/video file with the caption _transcribe_
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
  }

  try {
    if (typeof mediaMessage.download !== 'function') {
      throw new Error('Unable to download the attached media.');
    }

    const buffer = await mediaMessage.download();

    if (!buffer?.length) {
      throw new Error('The attached media is empty or could not be downloaded.');
    }

    if (buffer.length > MAX_FILE_SIZE) {
      await react(client, m, '❌');
      return sendInteractive(client, m, `╭─❏ 「 Eʀʀᴏʀ」
│ Maximum file size is 5 MB.
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
    }

    const result = await transcribeWithTalknotes(buffer);

    if (!result || typeof result.text !== 'string' || !result.text.trim()) {
      throw new Error('Failed to extract text. Please try again later.');
    }

    await react(client, m, '✅');
    return sendInteractive(client, m, `╭─❏ 「 Tʀᴀɴsᴄʀɪᴘᴛɪᴏɴ」
│ ${result.text.trim()}
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
  } catch (error) {
    console.error('Transcription error:', error?.message || error);
    await react(client, m, '❌');
    return sendInteractive(client, m, `╭─❏ 「 Eʀʀᴏʀ」
│ ${error?.message || 'An error occurred while processing the file.'}
╰───────────────
> 𝐔𝐥𝐭𝐫𝐚𝐓𝐞𝐜𝐡-𝐌𝐃`);
  }
};

async function react(client, m, emoji) {
  return client.sendMessage(m.chat, {
    react: { text: emoji, key: m.reactKey }
  }).catch(() => {});
}

function generateToken(secretKey) {
  const timestamp = Date.now().toString();
  const token = crypto
    .createHmac('sha256', secretKey)
    .update(timestamp)
    .digest('hex');

  return {
    'x-timestamp': timestamp,
    'x-token': token
  };
}

async function transcribeWithTalknotes(buffer) {
  const form = new FormData();
  form.append('file', buffer, {
    filename: 'audio.mp3',
    contentType: 'audio/mpeg'
  });

  const headers = {
    ...form.getHeaders(),
    ...generateToken(TALKNOTES_SECRET),
    referer: 'https://talknotes.io/',
    origin: 'https://talknotes.io',
    'user-agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Mobile Safari/537.36'
  };

  const { data } = await axios.post(TALKNOTES_URL, form, {
    headers,
    timeout: 60_000,
    maxBodyLength: MAX_FILE_SIZE + 1024 * 1024
  });

  return data;
}
