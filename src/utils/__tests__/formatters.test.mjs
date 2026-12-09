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
    assert.equal(formatIDR(6500000), 'Rp6.500.000');
    assert.equal(formatIDR(-1500000), '-Rp1.500.000');
    assert.equal(formatIDR(0), 'Rp0');
  });

  it('formats input display amount with space', () => {
    assert.equal(formatIDRInput(500000), 'Rp 500.000');
    assert.equal(formatIDRInput(0), 'Rp 0');
  });

  it('formats signed growth amounts', () => {
    assert.equal(formatSignedIDR(12500), '+Rp12.500');
    assert.equal(formatSignedIDR(-500), '-Rp500');
    assert.equal(formatSignedIDR(0), 'Rp0');
  });

  it('formats masked balance and account numbers', () => {
    assert.equal(formatIDRMasked(), 'Rp********');
    assert.equal(maskAccountNumber('1000000001'), '******001');
  });

  it('formats percentage with Indonesian comma decimal', () => {
    assert.equal(formatPercentage(75.5), '75,5%');
    assert.equal(formatPercentage(0.5, 2), '0,50%');
  });

  it('formats ISO timestamp into WIB string', () => {
    assert.equal(
      formatWIBTimestamp('2026-11-26T22:50:17+07:00'),
      '26 Nov 2026 · 22:50:17 WIB'
    );
  });

  it('extracts 2-letter uppercase initials', () => {
    assert.equal(getInitials('Nara Pratama'), 'NP');
    assert.equal(getInitials('Nara'), 'NA');
  });
});
