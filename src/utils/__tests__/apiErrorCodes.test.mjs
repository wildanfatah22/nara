import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BACKEND_ERROR_CODE_MAP,
  SESSION_TERMINATING_CODES,
  parseApiErrorBody,
  toApiErrorCode,
} from '@/services/api/errorCodes';
import { ApiClientError } from '@/services/api/types';
import { describePinError } from '@/features/transfer/utils/pinErrorMessages';

describe('toApiErrorCode', () => {
  it('maps every nara-services code from NARA-4000 to NARA-4024 plus 5000/5001', () => {
    for (let n = 4000; n <= 4024; n += 1) {
      assert.ok(BACKEND_ERROR_CODE_MAP[`NARA-${n}`], `missing NARA-${n}`);
    }
    assert.equal(toApiErrorCode('NARA-4003'), 'INVALID_PIN');
    assert.equal(toApiErrorCode('NARA-4008'), 'PIN_LOCKED');
    assert.equal(toApiErrorCode('NARA-4017'), 'SESSION_INVALID');
    assert.equal(toApiErrorCode('NARA-4023'), 'AUDIO_TOO_LARGE');
    assert.equal(toApiErrorCode('NARA-4024'), 'DUPLICATE_RESOURCE');
    assert.equal(toApiErrorCode('NARA-5001'), 'FEATURE_MAINTENANCE');
  });

  it('passes semantic codes through (mock) and defaults unknown codes', () => {
    assert.equal(toApiErrorCode('PIN_LOCKED'), 'PIN_LOCKED');
    assert.equal(toApiErrorCode('NARA-9999'), 'UNKNOWN_ERROR');
    assert.equal(toApiErrorCode(undefined), 'UNKNOWN_ERROR');
  });

  it('treats revoked/expired sessions as terminating', () => {
    assert.ok(SESSION_TERMINATING_CODES.has(toApiErrorCode('NARA-4017')));
    assert.ok(SESSION_TERMINATING_CODES.has(toApiErrorCode('NARA-4018')));
    assert.ok(!SESSION_TERMINATING_CODES.has(toApiErrorCode('NARA-4002')));
  });
});

describe('parseApiErrorBody', () => {
  it('reads the nara-services error envelope', () => {
    const parsed = parseApiErrorBody({
      success: false,
      error: {
        errorCode: 'NARA-4003',
        message: 'PIN salah.',
        details: { remainingAttempts: 2 },
        traceId: 'abc123',
      },
    });
    assert.deepEqual(parsed, {
      code: 'INVALID_PIN',
      message: 'PIN salah.',
      details: { remainingAttempts: 2 },
    });
  });

  it('keeps validation errors and falls back to friendly copy', () => {
    const withValidation = parseApiErrorBody({
      success: false,
      error: {
        errorCode: 'NARA-4000',
        message: 'Input tidak valid.',
        validationErrors: [{ field: 'email', message: 'format email salah' }],
      },
    });
    assert.equal(withValidation.details.validationErrors[0].field, 'email');

    const maintenance = parseApiErrorBody({
      success: false,
      error: { errorCode: 'NARA-5001', message: '' },
    });
    assert.equal(maintenance.message, 'Fitur ini sedang disiapkan. Coba lagi nanti, ya.');

    assert.equal(parseApiErrorBody(undefined).code, 'UNKNOWN_ERROR');
  });

  it('replaces English backend defaults with Indonesian copy, keeps Indonesian messages', () => {
    const english = parseApiErrorBody({
      success: false,
      error: { errorCode: 'NARA-4007', message: 'Insufficient account balance.' },
    });
    assert.equal(english.message, 'Saldo kamu tidak cukup untuk transaksi ini.');

    const pin = parseApiErrorBody({
      success: false,
      error: { errorCode: 'NARA-4003', message: 'The PIN you entered is incorrect.' },
    });
    assert.equal(pin.message, 'PIN yang kamu masukkan salah.');

    const custom = parseApiErrorBody({
      success: false,
      error: { errorCode: 'NARA-4006', message: 'Voucher ini sudah pernah digunakan.' },
    });
    assert.equal(custom.message, 'Voucher ini sudah pernah digunakan.');

    const audioTooLarge = parseApiErrorBody({
      success: false,
      error: { errorCode: 'NARA-4023', message: 'Uploaded audio file exceeds the maximum limit of 5MB.' },
    });
    assert.equal(audioTooLarge.code, 'AUDIO_TOO_LARGE');
    assert.match(audioTooLarge.message, /5 MB/);

    const duplicateAlias = parseApiErrorBody({
      success: false,
      error: { errorCode: 'NARA-4024', message: 'Code or alias is already in use.' },
    });
    assert.equal(duplicateAlias.code, 'DUPLICATE_RESOURCE');
    assert.match(duplicateAlias.message, /sudah digunakan/);

    // Unknown backend code with an English message: generic Indonesian copy.
    const unknown = parseApiErrorBody({
      success: false,
      error: { errorCode: 'NARA-9999', message: 'Something odd happened.' },
    });
    assert.equal(unknown.message, 'Terjadi kesalahan pada sistem. Coba lagi nanti.');
  });
});

describe('describePinError', () => {
  it('adds the WIB unlock time on PIN lock', () => {
    const err = new ApiClientError('PIN kamu diblokir sementara.', 423, 'PIN_LOCKED', {
      lockedUntil: '2026-12-07T14:05:00+07:00',
    });
    assert.deepEqual(describePinError(err), {
      locked: true,
      message: 'PIN kamu diblokir sementara. Bisa dicoba lagi pukul 14.05 WIB.',
    });
  });

  it('adds remaining attempts unless the message already says so', () => {
    const plain = new ApiClientError('PIN salah.', 401, 'INVALID_PIN', { remainingAttempts: 2 });
    assert.equal(describePinError(plain).message, 'PIN salah. Sisa 2 percobaan.');

    const mock = new ApiClientError('PIN salah. Sisa percobaan: 2 kali.', 401, 'INVALID_PIN', {
      remainingAttempts: 2,
    });
    assert.equal(describePinError(mock).message, 'PIN salah. Sisa percobaan: 2 kali.');
  });

  it('falls back to a generic message for unknown errors', () => {
    assert.equal(describePinError(new Error('boom')).locked, false);
  });
});
