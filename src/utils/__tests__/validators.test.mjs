import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  validateAccountNumber,
  validatePin,
  validateRecipientAlias,
  validateTransferAmount,
} from '../validators.ts';

describe('validators', () => {
  it('validates transfer amount against balance and admin fee', () => {
    assert.equal(validateTransferAmount(500000, 12500000, 2500).valid, true);
    assert.equal(validateTransferAmount(0, 12500000, 2500).valid, false);
    assert.equal(validateTransferAmount(5000, 12500000, 2500).valid, false);
    assert.equal(validateTransferAmount(12499000, 12500000, 2500).valid, false);
  });

  it('validates recipient alias max 25 chars', () => {
    assert.equal(validateRecipientAlias('ANDI WIJAYA'), null);
    assert.notEqual(validateRecipientAlias(''), null);
    assert.notEqual(validateRecipientAlias('A'.repeat(26)), null);
  });

  it('validates account numbers and 6-digit PINs', () => {
    assert.equal(validateAccountNumber('880011223344'), null);
    assert.notEqual(validateAccountNumber('123'), null);
    assert.equal(validatePin('123456'), true);
    assert.equal(validatePin('12345'), false);
    assert.equal(validatePin('12a456'), false);
  });
});
