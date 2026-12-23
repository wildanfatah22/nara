import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import { TransferConfirmScreen } from '@/features/transfer/screens/TransferConfirmScreen';
import { makeDraft } from './transferFixtures';

jest.mock('@/components', () => jest.requireActual('./componentsMock'));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => ({ goBack: jest.fn(), dispatch: jest.fn(), getState: jest.fn() }),
}));

type MutateOptions = { onSuccess: (r: unknown) => void; onError: (e: unknown) => void };
const mockTransfer = {
  mutate: jest.fn<(vars: unknown, opts: MutateOptions) => void>(),
  isPending: false,
};
const mockUnused = { mutate: jest.fn(), isPending: false };
jest.mock('@/features/transfer/hooks/useTransferData', () => ({
  useExecuteTransferMutation: () => mockTransfer,
  useExecuteAssistantTopupBillMutation: () => mockUnused,
  useExecuteQrisMutation: () => mockUnused,
}));

const mockAccounts = {
  accounts: [
    {
      id: 'acc_01',
      productName: 'TAPLUS BNI',
      accountNumber: '1000000001',
      effectiveBalance: 1_250_000,
      isPrimary: true,
    },
    {
      id: 'acc_02',
      productName: 'TAPLUS BISNIS',
      accountNumber: '1000000002',
      effectiveBalance: 5_400_000,
      isPrimary: false,
    },
  ],
};
jest.mock('@/features/transaksi/hooks/useTransaksiData', () => ({
  useAccounts: () => mockAccounts,
}));

const BI_FAST = { code: 'BI_FAST' as const, label: 'BI-FAST', adminFee: 2_500 };
const ONLINE = { code: 'REALTIME_ONLINE' as const, label: 'Online', adminFee: 6_500 };

/** A CIMB (other bank) draft with both methods, like the mockup. */
function otherBankDraft(overrides: Parameters<typeof makeDraft>[1] = {}) {
  const draft = makeDraft(5, overrides);
  draft.inquiry = {
    ...draft.inquiry,
    recipient: {
      accountHolderName: 'ANDI WIJAYA',
      bankCode: '022',
      bankName: 'CIMB NIAGA',
      accountNumber: '880011223344',
      initials: 'AW',
    },
    availableMethods: [BI_FAST, ONLINE],
  };
  return draft;
}

async function renderSheet(draft = otherBankDraft()) {
  const navigation = { goBack: jest.fn(), replace: jest.fn(), popToTop: jest.fn() };
  const props = {
    navigation,
    route: { key: 'c', name: 'TransferConfirm', params: { draft } },
  } as unknown as Parameters<typeof TransferConfirmScreen>[0];
  await render(<TransferConfirmScreen {...props} />);
  return { navigation };
}

async function typePin(pin: string) {
  for (const digit of pin) {
    await user.press(screen.getByText(digit));
  }
}

// A fresh userEvent per test, as in RNTL v14: presses go through the full press-in/press-out cycle.
let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  user = userEvent.setup();
});

describe('TransferConfirmScreen (sheet)', () => {
  beforeEach(() => {
    mockTransfer.mutate.mockReset();
  });

  it('recomputes the total from the chosen method fee', async () => {
    await renderSheet();
    expect(screen.getByText('Rp202.500')).toBeTruthy();
    await user.press(screen.getByLabelText('Online, biaya Rp6.500'));
    expect(screen.getByText('Rp206.500')).toBeTruthy();
  });

  it('lets a manual transfer switch source, but not a chat draft', async () => {
    await renderSheet();
    expect(screen.getByText('Ganti')).toBeTruthy();

    await renderSheet(
      otherBankDraft({ fromChat: true, assistantContext: { intentId: 'i1', kind: 'TRANSFER' } })
    );
    expect(screen.queryByText('Ganti')).toBeNull();

    // A recurring schedule run: no intent, but still a server-side draft with its source.
    await renderSheet(otherBankDraft({ fromChat: true }));
    expect(screen.queryByText('Ganti')).toBeNull();
  });

  it('blocks the slide when the balance is short and offers an account that is enough', async () => {
    await renderSheet(otherBankDraft({ amount: 2_000_000 }));
    expect(screen.getByText('Saldo belum cukup')).toBeTruthy();
    await user.press(screen.getByText('Saldo belum cukup'));
    expect(screen.queryByText('Masukkan PIN')).toBeNull();

    await user.press(screen.getByText('Pakai'));
    expect(screen.getByText('Geser untuk transfer')).toBeTruthy();
    expect(screen.getByText('TAPLUS BISNIS 1000000002')).toBeTruthy();
  });

  it('asks for the PIN in the same sheet and sends once with the chosen method', async () => {
    const { navigation } = await renderSheet();
    await user.press(screen.getByLabelText('Online, biaya Rp6.500'));
    await user.press(screen.getByText('Geser untuk transfer'));
    expect(screen.getByText('Masukkan PIN')).toBeTruthy();

    await typePin('123456');
    expect(mockTransfer.mutate).toHaveBeenCalledTimes(1);
    const [vars, opts] = mockTransfer.mutate.mock.calls[0];
    expect(vars).toMatchObject({
      idempotencyKey: expect.stringMatching(/^idem-/),
      payload: { transferMethod: 'REALTIME_ONLINE', sourceAccountId: 'acc_01', amount: 200_000 },
    });

    await act(async () => opts.onSuccess({ refId: 'R1' }));
    expect(navigation.replace).toHaveBeenCalledWith(
      'TransferSuccess',
      expect.objectContaining({ bankCode: '022', methodLabel: 'Online' })
    );
  });

  it('goes back from the PIN step to the confirmation', async () => {
    await renderSheet();
    await user.press(screen.getByText('Geser untuk transfer'));
    await user.press(screen.getByLabelText('Kembali ke konfirmasi'));
    expect(screen.getByText('Konfirmasi transfer')).toBeTruthy();
  });

  it('does not open the PIN step for an expired draft', async () => {
    await renderSheet(otherBankDraft());
    // Expire it after render: the check runs when the user slides.
    jest.useFakeTimers({ now: Date.now() + 6 * 60_000 });
    await user.press(screen.getByText('Geser untuk transfer'));
    jest.useRealTimers();
    expect(screen.queryByText('Masukkan PIN')).toBeNull();
    expect(screen.getByText(/Sesi konfirmasi habis/)).toBeTruthy();
  });
});
