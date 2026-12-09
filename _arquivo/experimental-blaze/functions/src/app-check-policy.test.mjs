import assert from 'node:assert/strict';
import test from 'node:test';
import { readAppCheckPolicy } from './app-check-policy.mjs';

test('App Check starts in observation-compatible mode unless explicitly enabled', () => {
  assert.deepEqual(readAppCheckPolicy({}), { enforceAppCheck: false, consumeAppCheckToken: false });
});

test('progressive enforcement is explicit and can precede replay-token consumption', () => {
  assert.deepEqual(readAppCheckPolicy({ ORDINIUM_ENFORCE_APP_CHECK: 'true' }), { enforceAppCheck: true, consumeAppCheckToken: false });
  assert.deepEqual(readAppCheckPolicy({ ORDINIUM_ENFORCE_APP_CHECK: 'true', ORDINIUM_CONSUME_APP_CHECK_TOKEN: 'true' }), { enforceAppCheck: true, consumeAppCheckToken: true });
});

test('single-use tokens cannot be enabled without enforcement', () => {
  assert.throws(() => readAppCheckPolicy({ ORDINIUM_CONSUME_APP_CHECK_TOKEN: 'true' }), /requires enforcement/);
});
