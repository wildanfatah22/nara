import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveNaraPresentation } from '@/components/nara/naraTypes';

describe('resolveNaraPresentation', () => {
  it('forces head-only happy mood below 40px per Character Style Guide', () => {
    const res = resolveNaraPresentation({
      variant: 'full',
      mood: 'concerned',
      pose: 'celebrating',
      size: 32,
    });
    assert.equal(res.variant, 'head');
    assert.equal(res.mood, 'happy');
    assert.ok(res.clearSpace >= 2);
  });

  it('auto-selects head below 72px and full at 72px+', () => {
    const small = resolveNaraPresentation({ size: 48, mood: 'thinking' });
    assert.equal(small.variant, 'head');
    assert.equal(small.mood, 'thinking');

    const large = resolveNaraPresentation({ size: 96, pose: 'waving' });
    assert.equal(large.variant, 'full');
    assert.equal(large.mood, 'happy');
  });

  it('applies default mood-pose pairing when mood is omitted', () => {
    const flying = resolveNaraPresentation({ size: 100, pose: 'flying' });
    assert.equal(flying.mood, 'excited');

    const explaining = resolveNaraPresentation({ size: 100, pose: 'explaining' });
    assert.equal(explaining.mood, 'confident');
  });
});
