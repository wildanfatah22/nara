import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isBiometricCancel } from '../../features/auth/utils/biometricErrors.ts';

describe('isBiometricCancel', () => {
  it('treats the cancel button and back gesture as a cancel', () => {
    assert.equal(
      isBiometricCancel(
        new Error('Could not authenticate the user: User canceled the authentication')
      ),
      true
    );
    assert.equal(isBiometricCancel(new Error('User canceled the operation.')), true);
  });

  it('treats a lockout or decrypt failure as a real failure', () => {
    assert.equal(isBiometricCancel(new Error('Could not authenticate the user: Lockout')), false);
    assert.equal(isBiometricCancel(new Error("Could not decrypt the value for key 'x'")), false);
    assert.equal(isBiometricCancel(undefined), false);
  });
});
