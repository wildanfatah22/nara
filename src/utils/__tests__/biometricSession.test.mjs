import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import {
  consumeAutoBiometricPrompt,
  markBiometricDeclined,
  resetBiometricSession,
} from '@/features/auth/utils/biometricSession';

describe('biometricSession', () => {
  beforeEach(() => {
    resetBiometricSession();
  });

  it('allows the automatic prompt exactly once per session', () => {
    assert.equal(consumeAutoBiometricPrompt(), true);
    assert.equal(consumeAutoBiometricPrompt(), false);
    assert.equal(consumeAutoBiometricPrompt(), false);
  });

  it('never auto-prompts again after the user declined', () => {
    markBiometricDeclined();
    assert.equal(consumeAutoBiometricPrompt(), false);
  });

  it('allows one automatic prompt again after the session is reset', () => {
    assert.equal(consumeAutoBiometricPrompt(), true);
    markBiometricDeclined();
    resetBiometricSession();
    assert.equal(consumeAutoBiometricPrompt(), true);
    assert.equal(consumeAutoBiometricPrompt(), false);
  });
});
