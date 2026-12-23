import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { QueryErrorState } from '@/components/molecules/QueryErrorState';

// A fresh userEvent per test, as in RNTL v14: presses go through the full press-in/press-out cycle.
let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  user = userEvent.setup();
});

describe('QueryErrorState', () => {
  it('names what failed and retries on "Coba lagi"', async () => {
    const onRetry = jest.fn();
    await render(<QueryErrorState subject="riwayat transaksi" onRetry={onRetry} />);

    expect(screen.getByText('Gagal memuat riwayat transaksi')).toBeTruthy();
    await user.press(screen.getByText('Coba lagi'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('blocks a second retry while one is running', async () => {
    const onRetry = jest.fn();
    await render(<QueryErrorState subject="saldo" onRetry={onRetry} isRetrying />);

    await user.press(screen.getByText('Memuat...'));
    expect(onRetry).not.toHaveBeenCalled();
  });
});
