import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, userEvent } from '@testing-library/react-native';
import { EwalletListScreen } from '@/features/ewallet/screens/EwalletListScreen';
import type { EwalletSummaryItem } from '@/services/api/types';

jest.mock('@/components', () => jest.requireActual('@/features/transfer/__tests__/componentsMock'));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => ({ goBack: jest.fn() }),
}));
let mockSummary: () => Promise<EwalletSummaryItem[]> = () => Promise.resolve([]);
jest.mock('@/services', () => ({
  apiService: { getEwalletSummaries: () => mockSummary() },
}));

const wallet = (code: string, isLinked: boolean): EwalletSummaryItem => ({
  id: isLinked ? `ew_${code}` : null,
  providerCode: code,
  providerName: code,
  isLinked,
  balance: isLinked ? 50000 : null,
});

async function renderScreen() {
  const navigation = { navigate: jest.fn(), goBack: jest.fn() };
  const props = {
    navigation,
    route: { key: 'el', name: 'EwalletList' },
  } as unknown as Parameters<typeof EwalletListScreen>[0];
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await render(
    <QueryClientProvider client={client}>
      <EwalletListScreen {...props} />
    </QueryClientProvider>
  );
  return navigation;
}

describe('EwalletListScreen', () => {
  let user: ReturnType<typeof userEvent.setup>;
  beforeEach(() => {
    user = userEvent.setup();
  });

  it('lists every provider, more than the five on Beranda', async () => {
    const codes = ['GOPAY', 'OVO', 'LINKAJA', 'DANA', 'SHOPEEPAY', 'ISAKU'];
    mockSummary = () => Promise.resolve(codes.map((c, i) => wallet(c, i < 2)));
    await renderScreen();
    for (const code of codes) {
      expect(await screen.findByText(code)).toBeTruthy();
    }
  });

  it('opens linking for a new provider and top-up for a linked one', async () => {
    mockSummary = () => Promise.resolve([wallet('GOPAY', true), wallet('DANA', false)]);
    const navigation = await renderScreen();

    await user.press(await screen.findByLabelText('Sambungkan DANA'));
    expect(navigation.navigate).toHaveBeenCalledWith('EwalletLink', {
      providerCode: 'DANA',
      providerName: 'DANA',
    });

    await user.press(screen.getByLabelText('Top-up GOPAY'));
    expect(navigation.navigate).toHaveBeenCalledWith('EwalletTopup', { providerCode: 'GOPAY' });
  });

  it('shows a retry instead of an empty list when the server fails', async () => {
    mockSummary = () => Promise.reject(new Error('503'));
    await renderScreen();
    expect(await screen.findByText('Gagal memuat e-wallet')).toBeTruthy();
    mockSummary = () => Promise.resolve([wallet('OVO', true)]);
    await user.press(screen.getByText('Coba lagi'));
    expect(await screen.findByText('OVO')).toBeTruthy();
  });
});
