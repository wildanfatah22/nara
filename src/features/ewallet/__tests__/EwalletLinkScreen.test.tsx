import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, userEvent } from '@testing-library/react-native';
import { EwalletLinkScreen } from '@/features/ewallet/screens/EwalletLinkScreen';
import type { EwalletSummaryItem } from '@/services/api/types';

jest.mock('@/components', () => jest.requireActual('@/features/transfer/__tests__/componentsMock'));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => ({ goBack: jest.fn() }),
}));
let mockWallets: EwalletSummaryItem[] = [];
jest.mock('@/services', () => ({
  apiService: { getEwalletSummaries: () => Promise.resolve(mockWallets) },
}));

const GOPAY = {
  id: 'ew_1',
  providerCode: 'GOPAY',
  providerName: 'GoPay',
  isLinked: false,
  balance: null,
};

async function renderScreen() {
  const navigation = { navigate: jest.fn(), goBack: jest.fn() };
  const props = {
    navigation,
    route: {
      key: 'el',
      name: 'EwalletLink',
      params: { providerCode: 'GOPAY', providerName: 'GoPay' },
    },
  } as unknown as Parameters<typeof EwalletLinkScreen>[0];
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await render(
    <QueryClientProvider client={client}>
      <EwalletLinkScreen {...props} />
    </QueryClientProvider>
  );
  return navigation;
}

describe('EwalletLinkScreen', () => {
  let user: ReturnType<typeof userEvent.setup>;
  beforeEach(() => {
    user = userEvent.setup();
  });

  it('uses the number on file and only continues after the user agrees', async () => {
    mockWallets = [{ ...GOPAY, maskedPhoneNumber: '0812****1111' }];
    const navigation = await renderScreen();
    expect(await screen.findByText('0812****1111')).toBeOnTheScreen();
    const next = screen.getByRole('button', { name: 'Lanjut ke GoPay' });
    expect(next).toBeDisabled();

    await user.press(screen.getByRole('checkbox'));
    expect(next).toBeEnabled();
    await user.press(next);
    expect(navigation.navigate).toHaveBeenCalledWith('EwalletVerify', {
      providerCode: 'GOPAY',
      providerName: 'GoPay',
      phoneNumber: undefined,
    });
  });

  it('asks for a number when none is on file and rejects one that is not 08…', async () => {
    mockWallets = [GOPAY];
    await renderScreen();
    const phone = await screen.findByLabelText('Nomor HP');

    await user.type(phone, '0712345678');
    expect(screen.getByText('Nomor HP diawali 08 dan berisi 10-13 angka.')).toBeOnTheScreen();
    await user.press(screen.getByRole('checkbox'));
    expect(screen.getByRole('button', { name: 'Lanjut ke GoPay' })).toBeDisabled();
  });

  it('sends the typed number to the verification step', async () => {
    mockWallets = [GOPAY];
    const navigation = await renderScreen();
    await user.type(await screen.findByLabelText('Nomor HP'), '081298765432');
    await user.press(screen.getByRole('checkbox'));
    await user.press(screen.getByRole('button', { name: 'Lanjut ke GoPay' }));
    expect(navigation.navigate).toHaveBeenCalledWith(
      'EwalletVerify',
      expect.objectContaining({ phoneNumber: '081298765432' })
    );
  });
});
