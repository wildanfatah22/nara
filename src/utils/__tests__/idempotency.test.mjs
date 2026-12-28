import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createIdempotencyKey, randomUuid } from '@/utils/idempotency';

describe('idempotency', () => {
  it('generates distinct non-empty UUIDs', () => {
    const a = randomUuid();
    const b = randomUuid();
    assert.ok(a.length >= 16);
    assert.notEqual(a, b);
  });

  it('prefixes idempotency keys and never repeats across calls', () => {
    const keys = new Set(Array.from({ length: 50 }, () => createIdempotencyKey()));
    assert.equal(keys.size, 50);
    for (const key of keys) {
      assert.ok(key.startsWith('idem-'), `expected idem- prefix, got ${key}`);
    }
    assert.ok(createIdempotencyKey('topup').startsWith('topup-'));
  });
});
