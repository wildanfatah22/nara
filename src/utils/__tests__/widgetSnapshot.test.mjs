import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildWidgetSnapshot, parseWidgetSnapshot } from '../../widget/snapshot.ts';

const user = { displayName: '  Wildan Fatah ' };

describe('buildWidgetSnapshot', () => {
  it('uses the first name, the primary account and at most two prompts', () => {
    const snapshot = buildWidgetSnapshot(
      user,
      [
        { productName: 'TAPLUS BISNIS', isPrimary: false },
        { productName: 'TAPLUS BNI', isPrimary: true },
      ],
      ['Transfer ke Dewi 200rb', 'Isi GoPay 100rb', 'Bayar listrik rumah']
    );
    assert.deepEqual(snapshot, {
      firstName: 'Wildan',
      accountLabel: 'TAPLUS BNI',
      prompts: ['Transfer ke Dewi 200rb', 'Isi GoPay 100rb'],
    });
  });

  it('falls back to the first account, or none', () => {
    const first = buildWidgetSnapshot(user, [{ productName: 'TAPLUS', isPrimary: false }], []);
    assert.equal(first.accountLabel, 'TAPLUS');
    assert.equal(buildWidgetSnapshot(user, [], []).accountLabel, '');
  });
});

describe('parseWidgetSnapshot', () => {
  it('round-trips a built snapshot', () => {
    const snapshot = buildWidgetSnapshot(user, [{ productName: 'TAPLUS', isPrimary: true }], ['a']);
    assert.deepEqual(parseWidgetSnapshot(JSON.stringify(snapshot)), snapshot);
  });

  it('rejects missing, broken or wrongly shaped data', () => {
    assert.equal(parseWidgetSnapshot(null), null);
    assert.equal(parseWidgetSnapshot('{not json'), null);
    assert.equal(parseWidgetSnapshot('null'), null);
    assert.equal(parseWidgetSnapshot('{"firstName":"A","accountLabel":"B"}'), null);
    assert.equal(parseWidgetSnapshot('{"firstName":"A","accountLabel":"B","prompts":[1]}'), null);
  });
});
