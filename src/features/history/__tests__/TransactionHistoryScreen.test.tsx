import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { TransactionHistoryScreen } from '@/features/history/screens/TransactionHistoryScreen';
import type { TransactionHistoryItem } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';

jest.mock('@/components', () => jest.requireActual('@/features/transfer/__tests__/componentsMock'));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => ({ goBack: jest.fn() }),
}));
jest.mock('@/features/history/components/AboutProofBottomSheet', () => ({
  AboutProofBottomSheet: () => null,
}));

const ITEM: TransactionHistoryItem = {
  id: 'tx_01',
  accountId: 'acc_01',
  date: '2026-12-20T09:15:00+07:00',
  dateGroupLabel: '20 Des 2026',
  title: 'Transfer ke SITI RAHMAWATI',
  subtitle: 'BNI 2000000001',
  methodLabel: 'Transfer',
  status: 'SUCCESS',
  statusLabel: 'Berhasil',
  type: 'EXPENSE',
  amount: 150_000,
} as TransactionHistoryItem;

const mockQuery = {
  isLoading: false,
  isError: false,
  isFetching: false,
  data: undefined as { items: TransactionHistoryItem[] } | undefined,
  refetch: jest.fn(async () => {}),
};
jest.mock('@/features/history/hooks/useHistoryData', () => ({
  useTransactionHistory: () => mockQuery,
}));

const props = {
  navigation: { navigate: jest.fn(), goBack: jest.fn() },
  route: { key: 'h', name: 'TransactionHistory', params: undefined },
} as unknown as Parameters<typeof TransactionHistoryScreen>[0];

describe('TransactionHistoryScreen', () => {
  let user: ReturnType<typeof userEvent.setup>;
  beforeEach(() => {
    user = userEvent.setup();
    Object.assign(mockQuery, { isLoading: false, isError: false, data: undefined });
    mockQuery.refetch.mockClear();
    useUiStore.setState({ shouldShowHistorySkeleton: false });
  });

  it('shows skeletons while the first page loads', async () => {
    mockQuery.isLoading = true;
    await render(<TransactionHistoryScreen {...props} />);
    expect(screen.getAllByTestId('skeleton').length).toBeGreaterThan(0);
    expect(screen.queryByText('Tidak ada transaksi ditemukan')).toBeNull();
  });

  it('offers a retry when the history fails to load', async () => {
    mockQuery.isError = true;
    await render(<TransactionHistoryScreen {...props} />);
    expect(screen.getByText(/riwayat transaksi/)).toBeOnTheScreen();

    await user.press(screen.getByText('Coba lagi'));
    expect(mockQuery.refetch).toHaveBeenCalledTimes(1);
  });

  it('explains an empty month instead of a blank screen', async () => {
    mockQuery.data = { items: [] };
    await render(<TransactionHistoryScreen {...props} />);
    expect(screen.getByText('Tidak ada transaksi ditemukan')).toBeOnTheScreen();
  });

  it('groups transactions by date and opens the detail on tap', async () => {
    mockQuery.data = { items: [ITEM] };
    await render(<TransactionHistoryScreen {...props} />);
    expect(screen.getByText('20 Des 2026')).toBeOnTheScreen();
    expect(screen.getByText('-Rp150.000')).toBeOnTheScreen();

    await user.press(screen.getByText('Transfer ke SITI RAHMAWATI'));
    expect(props.navigation.navigate).toHaveBeenCalledWith('TransactionDetail', { item: ITEM });
  });
});
