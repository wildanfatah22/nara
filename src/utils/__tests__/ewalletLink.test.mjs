import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EWALLET_PHONE_PATTERN, maskPhone, phoneOnFile } from '@/utils/ewalletLink';

const wallet = (providerCode, maskedPhoneNumber) => ({
  providerCode,
  providerName: providerCode,
  isLinked: false,
  balance: null,
  maskedPhoneNumber,
});

describe('ewalletLink', () => {
  it("prefers the provider's own number, then the first wallet with one", () => {
    const list = [
      wallet('GOPAY', null),
      wallet('LINKAJA', '0812****1111'),
      wallet('OVO', '0857****2222'),
    ];
    assert.equal(phoneOnFile(list, 'ovo'), '0857****2222');
    assert.equal(phoneOnFile(list, 'GOPAY'), '0812****1111');
    assert.equal(phoneOnFile([], 'OVO'), null);
    assert.equal(phoneOnFile(undefined, 'OVO'), null);
  });

  it('validates and masks a typed number', () => {
    assert.ok(EWALLET_PHONE_PATTERN.test('081200001111'));
    assert.ok(!EWALLET_PHONE_PATTERN.test('12345'));
    assert.ok(!EWALLET_PHONE_PATTERN.test('0812'));
    assert.equal(maskPhone('085799998888'), '0857****8888');
  });
});
