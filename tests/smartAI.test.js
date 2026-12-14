import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import { generateImage, generateAgnesVideo, detectImagePrompt } from '../UltraCore/libraries/smartAI.js';

test('Agnes image generation requests 2K base64 output with a reduced aspect ratio', async () => {
  const originalPost = axios.post;
  const image = Buffer.alloc(2048, 0x5a);
  let request;
  axios.post = async (url, body, config) => {
    request = { url, body, config };
    return { status: 200, data: { data: [{ b64_json: image.toString('base64') }] } };
  };
  try {
    const result = await generateImage('photorealistic futuristic skyline', { apiKey: 'test-key', width: 1920, height: 1080 });
    assert.ok(Buffer.isBuffer(result));
    assert.equal(result.length, image.length);
    assert.equal(request.url, 'https://apihub.agnes-ai.com/v1/images/generations');
    assert.equal(request.body.model, 'agnes-image-2.5-flash');
    assert.equal(request.body.prompt, 'photorealistic futuristic skyline');
    assert.equal(request.body.size, '2K');
    assert.equal(request.body.ratio, '16:9');
    assert.equal(request.body.return_base64, true);
    assert.equal(request.config.headers.Authorization, 'Bearer test-key');
  } finally {
    axios.post = originalPost;
  }
});

test('Agnes image generation downloads URL output as an array buffer', async () => {
  const originalPost = axios.post;
  const originalGet = axios.get;
  const image = Buffer.alloc(1500, 0x3a);
  let downloaded;
  axios.post = async () => ({ status: 200, data: { data: [{ url: 'https://images.example/generated.png' }] } });
  axios.get = async (url, config) => {
    downloaded = { url, config };
    return { data: image };
  };
  try {
    const result = await generateImage('a real photograph of a red bicycle', { apiKey: 'test-key' });
    assert.ok(Buffer.isBuffer(result));
    assert.equal(result.length, image.length);
    assert.equal(downloaded.url, 'https://images.example/generated.png');
    assert.equal(downloaded.config.responseType, 'arraybuffer');
  } finally {
    axios.post = originalPost;
    axios.get = originalGet;
  }
});

test('image prompt detection retains futuristic and photorealistic descriptions', () => {
  assert.match(detectImagePrompt('Create a futuristic image of a city on Mars'), /futuristic image of a city on Mars/i);
  assert.match(detectImagePrompt('Generate a photorealistic photo of a mountain lake'), /photorealistic photo of a mountain lake/i);
  assert.match(detectImagePrompt('Generate a photorealistic portrait of a woman in golden-hour light'), /photorealistic portrait of a woman/i);
});

test('Agnes video generation submits and polls using the shared key', async () => {
  const calls = [];
  const client = {
    post: async (url, body, config) => {
      calls.push({ method: 'POST', url, body, config });
      return { status: 202, data: { video_id: 'mock-video-id', status: 'queued' } };
    },
    get: async (url, config) => {
      calls.push({ method: 'GET', url, config });
      return { status: 200, data: { status: 'completed', url: 'https://videos.example/mock.mp4' } };
    }
  };
  const videoUrl = await generateAgnesVideo('A cinematic futuristic city at night', {
    apiKey: 'test-key', client, sleep: async () => {}
  });
  assert.equal(videoUrl, 'https://videos.example/mock.mp4');
  assert.equal(calls[0].url, 'https://apihub.agnes-ai.com/v1/videos');
  assert.equal(calls[0].body.model, 'agnes-video-2.5-flash');
  assert.equal(calls[0].body.mode, 'text');
  assert.equal(calls[0].body.seconds, '5');
  assert.equal(calls[0].body.size, '720P');
  assert.equal(calls[0].body.aspect_ratio, '16:9');
  assert.equal(calls[0].body.n, 1);
  assert.equal(calls[0].config.headers.Authorization, 'Bearer test-key');
  assert.match(calls[1].url, /\/agnesapi\?video_id=mock-video-id&model_name=agnes-video-2\.5-flash$/);
});

test('Agnes video generation skips cleanly when no key is configured', async () => {
  let called = false;
  const result = await generateAgnesVideo('test prompt', {
    apiKey: '',
    client: { post: async () => { called = true; }, get: async () => { called = true; } }
  });
  assert.equal(result, null);
  assert.equal(called, false);
});
