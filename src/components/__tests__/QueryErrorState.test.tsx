import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { QueryErrorState } from '@/components/molecules/QueryErrorState';

describe('QueryErrorState', () => {
  it('names what failed and retries on "Coba lagi"', async () => {
    const onRetry = jest.fn();
    await render(<QueryErrorState subject="riwayat transaksi" onRetry={onRetry} />);

    expect(screen.getByText('Gagal memuat riwayat transaksi')).toBeTruthy();
    await fireEvent.press(screen.getByText('Coba lagi'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('blocks a second retry while one is running', async () => {
    const onRetry = jest.fn();
    await render(<QueryErrorState subject="saldo" onRetry={onRetry} isRetrying />);

    await fireEvent.press(screen.getByText('Memuat...'));
    expect(onRetry).not.toHaveBeenCalled();
  });
});
