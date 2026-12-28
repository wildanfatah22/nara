import React from 'react';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { BackHandler } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, userEvent } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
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
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
const mockRewards: { data: unknown } = { data: undefined };
jest.mock('@/features/assistant/hooks/useRewards', () => ({
  useRewardsWallet: () => mockRewards,
}));

async function renderSuccess(params: Record<string, unknown> = {}) {
  const navigation = { reset: jest.fn(), navigate: jest.fn() };
  const props = {
    navigation,
    route: { key: 'ok', name: 'TransferSuccess', params: { receipt, bankCode: '009', ...params } },
  } as unknown as Parameters<typeof TransferSuccessScreen>[0];
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  await render(
    <QueryClientProvider client={client}>
      <TransferSuccessScreen {...props} />
    </QueryClientProvider>
  );
  return { navigation };
}

// A fresh userEvent per test, as in RNTL v14: presses go through the full press-in/press-out cycle.
let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  user = userEvent.setup();
});

describe('TransferSuccessScreen', () => {
  beforeEach(() => {
    mockRewards.data = undefined;
  });

  it('sends Android Back home instead of back to Konfirmasi', async () => {
    const addListener = jest.spyOn(BackHandler, 'addEventListener');
    const { navigation } = await renderSuccess();

    const backHandler = addListener.mock.calls.find(
      ([event]) => event === 'hardwareBackPress'
    )?.[1];
    expect(backHandler).toBeDefined();
    expect((backHandler as () => boolean)()).toBe(true);
    expect(navigation.reset).toHaveBeenCalledWith({ index: 0, routes: [{ name: 'Dashboard' }] });
  });

  it('copies the Ref ID and names the fee after the method', async () => {
    await renderSuccess({ methodLabel: 'BI-FAST' });
    expect(screen.getByText('Biaya BI-FAST')).toBeTruthy();
    await user.press(screen.getByLabelText('Salin Ref ID'));
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(receipt.refId);
  });

  it('offers to go back to NARA only after a chat transfer', async () => {
    await renderSuccess();
    expect(screen.queryByText('Lanjut ngobrol dengan NARA')).toBeNull();

    const { navigation } = await renderSuccess({ fromChat: true });
    await user.press(screen.getByText('Lanjut ngobrol dengan NARA'));
    expect(navigation.reset).toHaveBeenCalledWith({
      index: 1,
      routes: [{ name: 'Dashboard' }, { name: 'SahabatWondr' }],
    });
  });

  it('shows how many stamps are left on the running action quest', async () => {
    mockRewards.data = {
      quests: [
        { id: 'q1', questType: 'ACTION_COUNT', status: 'ACTIVE', targetCount: 5, currentCount: 3 },
      ],
    };
    await renderSuccess();
    expect(screen.getByText('Stempel quest bertambah')).toBeTruthy();
    expect(screen.getByText('2 lagi untuk klaim voucher')).toBeTruthy();
  });

  it('points to the voucher when the action quest is done but not claimed', async () => {
    mockRewards.data = {
      quests: [
        { id: 'q1', questType: 'ACTION_COUNT', status: 'COMPLETED', targetCount: 3, currentCount: 4 },
      ],
    };
    await renderSuccess();
    expect(screen.getByText('Quest selesai')).toBeTruthy();
    expect(screen.getByText('Voucher siap diklaim')).toBeTruthy();
  });

  it('names a top-up as a top-up and has no recipient to save', async () => {
    await renderSuccess({ kind: 'EWALLET' });
    expect(screen.getByText('Isi saldo berhasil')).toBeTruthy();
    expect(screen.queryByText('Simpan penerima')).toBeNull();

    await renderSuccess();
    expect(screen.getByText('Transfer berhasil')).toBeTruthy();
    expect(screen.getByText('Simpan penerima')).toBeTruthy();
  });

  it('does not promise a stamp when no action quest is running', async () => {
    mockRewards.data = {
      quests: [
        { id: 'q1', questType: 'ACTION_COUNT', status: 'CLAIMED', targetCount: 3, currentCount: 4 },
      ],
    };
    await renderSuccess();
    expect(screen.queryByText(/stempel quest/i)).toBeNull();
    expect(screen.getByText('Lihat quest dan reward')).toBeTruthy();
  });
});
