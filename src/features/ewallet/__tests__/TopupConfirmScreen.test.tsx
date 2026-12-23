import React from 'react';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, userEvent } from '@testing-library/react-native';
import { TopupConfirmScreen } from '@/features/ewallet/screens/TopupConfirmScreen';
import { makeDraft } from '@/features/transfer/__tests__/transferFixtures';

jest.mock('@/components', () => jest.requireActual('@/features/transfer/__tests__/componentsMock'));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => ({ goBack: jest.fn(), dispatch: jest.fn(), getState: jest.fn() }),
}));
jest.mock('@/services', () => ({
  apiService: { getEwalletSummaries: () => Promise.resolve([]) },
}));

const topupDraft = (minutesLeft: number) =>
  makeDraft(minutesLeft, {
    amount: 50_000,
    adminFee: 1_500,
    assistantContext: { intentId: 'intent_1', kind: 'EWALLET', optionId: 'tb_gopay_01' },
  });

let client: QueryClient;

async function renderScreen(minutesLeft: number) {
  const navigation = { navigate: jest.fn(), goBack: jest.fn() };
  const props = {
    navigation,
    route: { key: 'tc', name: 'TopupConfirm', params: { draft: topupDraft(minutesLeft) } },
  } as unknown as Parameters<typeof TopupConfirmScreen>[0];
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  await render(
    <QueryClientProvider client={client}>
      <TopupConfirmScreen {...props} />
    </QueryClientProvider>
  );
  return navigation;
}

// A fresh userEvent per test, as in RNTL v14: presses go through the full press-in/press-out cycle.
let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  user = userEvent.setup();
});

describe('TopupConfirmScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  afterEach(() => client.clear());

  it('reuses one idempotency key when the top-up slider is completed twice', async () => {
    const navigation = await renderScreen(5);
    await user.press(screen.getByText('Geser untuk top-up'));
    await user.press(screen.getByText('Geser untuk top-up'));

    expect(navigation.navigate).toHaveBeenCalledTimes(2);
    const [first, second] = navigation.navigate.mock.calls.map(
      (call) => (call[1] as { idempotencyKey: string }).idempotencyKey
    );
    expect(first).toMatch(/^idem-/);
    expect(second).toBe(first);
  });

  it('stops at the expired sheet instead of asking for the PIN', async () => {
    const navigation = await renderScreen(-1);
    await user.press(screen.getByText('Geser untuk top-up'));

    expect(navigation.navigate).not.toHaveBeenCalled();
    expect(screen.getByText('Sesi konfirmasi habis')).toBeTruthy();
  });
});
