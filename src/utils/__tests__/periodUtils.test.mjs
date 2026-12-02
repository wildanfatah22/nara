import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatPeriodMonthYear,
  formatShortPeriodMonthYear,
  formatWibDateLabel,
  getCurrentWibDateIso,
  getCurrentWibPeriodYm,
  getDaysAgoWibIso,
  getDefaultActivePeriod,
  getRecentMonthPills,
  getRecentPeriods,
  shiftPeriodYm,
} from '../periodUtils.ts';

describe('periodUtils (Dynamic WIB calendar & periods)', () => {
  it('computes WIB date & period across UTC midnight boundary', () => {
    // 2026-12-31 18:30 UTC is already 2027-01-01 01:30 WIB
    const newYearWib = new Date('2026-12-31T18:30:00Z');
    assert.equal(getCurrentWibDateIso(newYearWib), '2027-01-01');
    assert.equal(getCurrentWibPeriodYm(newYearWib), '2027-01');
    assert.equal(getDaysAgoWibIso(2, newYearWib), '2026-12-30');
  });

  it('selects live month when USE_MOCK_API is false and mock period when true', () => {
    const decDate = new Date('2026-12-02T04:50:00Z');
    assert.equal(getDefaultActivePeriod(false, decDate), '2026-12');
    assert.equal(getDefaultActivePeriod(true, decDate), '2026-11');
  });

  it('generates recent periods & month pills including year rollover', () => {
    assert.equal(shiftPeriodYm('2026-12', 1), '2027-01');
    assert.equal(shiftPeriodYm('2026-01', -1), '2025-12');

    const periods = getRecentPeriods('2027-01', 3);
    assert.deepEqual(periods, ['2026-11', '2026-12', '2027-01']);

    const pills = getRecentMonthPills('2026-12', 6);
    assert.equal(pills.length, 6);
    assert.deepEqual(pills[0], { key: '2026-07', label: 'Jul' });
    assert.deepEqual(pills[5], { key: '2026-12', label: 'Des' });
  });

  it('formats Indonesian period and WIB date strings cleanly', () => {
    assert.equal(formatPeriodMonthYear('2026-12'), 'Desember 2026');
    assert.equal(formatShortPeriodMonthYear('2026-12'), 'Des 2026');
    const dt = new Date('2026-12-02T04:50:00Z'); // 11:50 WIB
    assert.equal(formatWibDateLabel(dt, true), '2 Des 2026 · 11:50 WIB');
    assert.equal(formatWibDateLabel(dt, false), '2 Des 2026');
  });
});
