import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isDraftExpired, restartPopCount } from '../../features/transfer/utils/draftExpiry.ts';

const now = Date.parse('2026-12-21T03:00:00.000Z');
const draftExpiringAt = (iso, assistantContext) => ({
  inquiry: { expiresAt: iso },
  assistantContext,
});

describe('isDraftExpired', () => {
  it('is false before expiresAt and true from expiresAt on', () => {
    assert.equal(isDraftExpired(draftExpiringAt('2026-12-21T03:00:01.000Z'), now), false);
    assert.equal(isDraftExpired(draftExpiringAt('2026-12-21T03:00:00.000Z'), now), true);
    assert.equal(isDraftExpired(draftExpiringAt('2026-12-21T02:59:00+00:00'), now), true);
  });

  it('never expires QRIS drafts or drafts with an unreadable date', () => {
    const qris = draftExpiringAt('2026-12-21T02:00:00.000Z', { kind: 'QRIS', intentId: 'q' });
    assert.equal(isDraftExpired(qris, now), false);
    assert.equal(isDraftExpired(draftExpiringAt('bukan tanggal'), now), false);
  });
});

describe('restartPopCount', () => {
  it('skips TransferDetail so manual transfers go back to a fresh inquiry', () => {
    const routes = [
      'Dashboard',
      'TransferHub',
      'TransferDetail',
      'TransferConfirm',
      'PinVerification',
    ];
    assert.equal(restartPopCount(routes, 4), 3); // lands on TransferHub
    assert.equal(restartPopCount(routes, 3), 2);
  });

  it('goes back to the chat for assistant drafts', () => {
    const routes = ['Dashboard', 'SahabatWondr', 'TransferConfirm', 'PinVerification'];
    assert.equal(restartPopCount(routes, 3), 2); // lands on SahabatWondr
  });

  it('pops one screen when TransferConfirm is missing', () => {
    assert.equal(restartPopCount(['Dashboard', 'PinVerification'], 1), 1);
  });
});
