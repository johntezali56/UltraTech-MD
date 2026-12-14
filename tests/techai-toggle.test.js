import test from 'node:test';
import assert from 'node:assert/strict';
import { isTechAIEnabled } from '../UltraCore/libraries/techaiGate.js';

test('TechAI is enabled only for explicit true settings', () => {
  assert.equal(isTechAIEnabled({ techai: true }), true);
  assert.equal(isTechAIEnabled({ techai: 'true' }), true);
});

test('TechAI remains disabled when setting is absent, false, or malformed', () => {
  assert.equal(isTechAIEnabled({ techai: false }), false);
  assert.equal(isTechAIEnabled({ techai: 'false' }), false);
  assert.equal(isTechAIEnabled({}), false);
  assert.equal(isTechAIEnabled(null), false);
  assert.equal(isTechAIEnabled({ techai: 1 }), false);
});
