import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  FALLBACK_LOCATION,
  formatDistance,
  haversineKm,
  parseBranchDoc,
  sortByDistance,
} from '../../features/location/utils/branchLocations.ts';

const valid = (overrides = {}) => ({
  name: 'BNI KC Thamrin',
  type: 'BRANCH',
  address: 'Jl. M.H. Thamrin No. 1, Jakarta Pusat',
  lat: -6.1951,
  lng: 106.8231,
  hours: 'Senin-Jumat 08.00-15.00 WIB',
  active: true,
  ...overrides,
});

describe('haversineKm', () => {
  it('measures Monas to Bundaran HI at about 2,2 km', () => {
    const km = haversineKm(FALLBACK_LOCATION, { lat: -6.1949, lng: 106.8231 });
    assert.ok(km > 2.0 && km < 2.4, `got ${km}`);
  });

  it('is zero for the same point and symmetric', () => {
    const a = { lat: -6.2, lng: 106.8 };
    const b = { lat: -6.3, lng: 106.9 };
    assert.equal(haversineKm(a, a), 0);
    assert.equal(haversineKm(a, b), haversineKm(b, a));
  });
});

describe('formatDistance', () => {
  it('uses metres under 1 km and a decimal comma above', () => {
    assert.equal(formatDistance(0.853), '850 m');
    assert.equal(formatDistance(0.001), '10 m');
    assert.equal(formatDistance(1.24), '1,2 km');
    assert.equal(formatDistance(12), '12,0 km');
  });
});

describe('parseBranchDoc', () => {
  it('keeps a valid active document', () => {
    const { active, ...fields } = valid();
    assert.equal(active, true);
    assert.deepEqual(parseBranchDoc('a', valid()), { id: 'a', ...fields });
  });

  it('drops inactive, mistyped or out-of-range documents', () => {
    assert.equal(parseBranchDoc('a', valid({ active: false })), null);
    assert.equal(parseBranchDoc('a', valid({ type: 'KIOSK' })), null);
    assert.equal(parseBranchDoc('a', valid({ lat: '-6.2' })), null);
    assert.equal(parseBranchDoc('a', valid({ lng: 200 })), null);
    assert.equal(parseBranchDoc('a', valid({ name: '   ' })), null);
    assert.equal(parseBranchDoc('a', valid({ hours: 'x'.repeat(61) })), null);
  });
});

describe('sortByDistance', () => {
  const near = { id: 'n', ...valid(), type: 'ATM', lat: -6.176, lng: 106.828 };
  const far = { id: 'f', ...valid(), type: 'BRANCH', lat: -6.3, lng: 106.9 };

  it('puts the nearest first and filters by category', () => {
    assert.deepEqual(
      sortByDistance([far, near], FALLBACK_LOCATION, null).map((b) => b.id),
      ['n', 'f']
    );
    assert.deepEqual(
      sortByDistance([far, near], FALLBACK_LOCATION, 'BRANCH').map((b) => b.id),
      ['f']
    );
  });
});
