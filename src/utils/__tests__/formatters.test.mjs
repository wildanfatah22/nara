import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatIDR,
  formatIDRInput,
  formatIDRMasked,
  formatPercentage,
  formatSignedIDR,
  formatWIBTimestamp,
  getInitials,
  maskAccountNumber,
} from '../formatters.ts';

describe('formatters', () => {
  it('formats positive and negative IDR amounts without decimals', () => {
    assert.equal(formatIDR(500000), 'Rp500.000');
    assert.equal(formatIDR(8298000), 'Rp8.298.000');
    assert.equal(formatIDR(-4593277), '-Rp4.593.277');
    assert.equal(formatIDR(0), 'Rp0');
  });

  it('formats input display amount with space', () => {
    assert.equal(formatIDRInput(500000), 'Rp 500.000');
    assert.equal(formatIDRInput(0), 'Rp 0');
  });

  it('formats signed growth amounts', () => {
    assert.equal(formatSignedIDR(1982), '+Rp1.982');
    assert.equal(formatSignedIDR(-500), '-Rp500');
    assert.equal(formatSignedIDR(0), 'Rp0');
  });

  it('formats masked balance and account numbers', () => {
    assert.equal(formatIDRMasked(), 'Rp********');
    assert.equal(maskAccountNumber('2108565954'), '******954');
  });

  it('formats percentage with Indonesian comma decimal', () => {
    assert.equal(formatPercentage(85.6), '85,6%');
    assert.equal(formatPercentage(0.39, 2), '0,39%');
  });

  it('formats ISO timestamp into WIB string', () => {
    assert.equal(
      formatWIBTimestamp('2026-11-26T22:50:17+07:00'),
      '26 Nov 2026 · 22:50:17 WIB'
    );
  });

  it('extracts 2-letter uppercase initials', () => {
    assert.equal(getInitials('Wildan Fatahillah Akbar'), 'WF');
    assert.equal(getInitials('Wildan'), 'WI');
  });
});
