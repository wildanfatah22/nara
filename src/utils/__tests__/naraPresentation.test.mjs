import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveNaraPoseImage, resolveNaraPresentation } from '@/components/atoms/nara/naraTypes';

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

describe('resolveNaraPoseImage', () => {
  it('waves hello whenever the pose is waving', () => {
    assert.equal(resolveNaraPoseImage('happy', 'waving'), 'hello');
    assert.equal(resolveNaraPoseImage('concerned', 'waving'), 'hello');
  });

  it('lets a worried or thinking face win over the pose', () => {
    assert.equal(resolveNaraPoseImage('concerned', 'pointing'), 'oops');
    assert.equal(resolveNaraPoseImage('surprised', 'explaining'), 'oops');
    assert.equal(resolveNaraPoseImage('thinking', 'standing'), 'think');
    assert.equal(resolveNaraPoseImage('curious', 'pointing'), 'think');
  });

  it('maps the remaining poses and moods to their renders', () => {
    assert.equal(resolveNaraPoseImage('confident', 'celebrating'), 'celebrate');
    assert.equal(resolveNaraPoseImage('excited', 'flying'), 'celebrate');
    assert.equal(resolveNaraPoseImage('confident', 'explaining'), 'point');
    assert.equal(resolveNaraPoseImage('encouraging', 'walking'), 'love');
    assert.equal(resolveNaraPoseImage('calm', 'standing'), 'idle');
    assert.equal(resolveNaraPoseImage('happy', 'holding'), 'idle');
  });
});
