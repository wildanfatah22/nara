import React from 'react';
import { describe, expect, it, jest } from '@jest/globals';
import { BackHandler } from 'react-native';
import { render } from '@testing-library/react-native';
import { TransferSuccessScreen } from '@/features/transfer/screens/TransferSuccessScreen';
import { receipt } from './transferFixtures';

jest.mock('@/components', () => jest.requireActual('./componentsMock'));
jest.mock('@react-navigation/native', () => {
  const { useEffect } = jest.requireActual<typeof React>('react');
  return {
    ...jest.requireActual<object>('@react-navigation/native'),
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});
jest.mock('@/features/transfer/hooks/useTransferData', () => ({
  useSaveRecipientMutation: () => ({ mutate: jest.fn(), isPending: false }),
}));

describe('TransferSuccessScreen', () => {
  it('sends Android Back home instead of back to Konfirmasi', async () => {
    const addListener = jest.spyOn(BackHandler, 'addEventListener');
    const navigation = { reset: jest.fn(), navigate: jest.fn() };
    const props = {
      navigation,
      route: { key: 'ok', name: 'TransferSuccess', params: { receipt, bankCode: '009' } },
    } as unknown as Parameters<typeof TransferSuccessScreen>[0];

    await render(<TransferSuccessScreen {...props} />);

    const backHandler = addListener.mock.calls.find(
      ([event]) => event === 'hardwareBackPress'
    )?.[1];
    expect(backHandler).toBeDefined();
    expect((backHandler as () => boolean)()).toBe(true);
    expect(navigation.reset).toHaveBeenCalledWith({ index: 0, routes: [{ name: 'Dashboard' }] });
  });
});
