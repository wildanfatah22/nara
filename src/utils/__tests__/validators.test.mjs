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
    assert.equal(validateTransferAmount(500000, 4040760, 2500).valid, true);
    assert.equal(validateTransferAmount(0, 4040760, 2500).valid, false);
    assert.equal(validateTransferAmount(5000, 4040760, 2500).valid, false);
    assert.equal(validateTransferAmount(4040000, 4040760, 2500).valid, false);
  });

  it('validates recipient alias max 25 chars', () => {
    assert.equal(validateRecipientAlias('WILDAN FATAHILLAH AKBAR'), null);
    assert.notEqual(validateRecipientAlias(''), null);
    assert.notEqual(validateRecipientAlias('A'.repeat(26)), null);
  });

  it('validates account numbers and 6-digit PINs', () => {
    assert.equal(validateAccountNumber('763870991000'), null);
    assert.notEqual(validateAccountNumber('123'), null);
    assert.equal(validatePin('123456'), true);
    assert.equal(validatePin('12345'), false);
    assert.equal(validatePin('12a456'), false);
  });
});
