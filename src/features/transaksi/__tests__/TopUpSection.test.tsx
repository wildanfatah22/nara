import { describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { TopUpSection } from '@/features/transaksi/components/TopUpSection';
import type { EwalletSummaryItem } from '@/services/api/types';

const wallet = (code: string, isLinked: boolean): EwalletSummaryItem => ({
  id: isLinked ? `ew_${code}` : null,
  providerCode: code,
  providerName: code,
  isLinked,
  balance: isLinked ? 10000 : null,
});

describe('TopUpSection', () => {
  it('shows at most five wallets on Beranda and never hides a linked one', async () => {
    // Linked wallets come last from the server here; they must still make the cut.
    const ewallets = [
      ...['DANA', 'SHOPEEPAY', 'ISAKU', 'SAKUKU', 'DOKU'].map((c) => wallet(c, false)),
      wallet('GOPAY', true),
      wallet('OVO', true),
    ];
    await render(<TopUpSection ewallets={ewallets} onPressProvider={jest.fn()} />);

    expect(screen.getByLabelText('Top-up GOPAY')).toBeTruthy();
    expect(screen.getByLabelText('Top-up OVO')).toBeTruthy();
    expect(screen.getAllByRole('button')).toHaveLength(5);
    expect(screen.queryByLabelText('Sambungkan SAKUKU')).toBeNull();
  });
});
