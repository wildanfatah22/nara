import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import { NewRecipientScreen } from '@/features/transfer/screens/NewRecipientScreen';
import { ApiClientError } from '@/services/api/types';

jest.mock('@/components', () => jest.requireActual('./componentsMock'));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => ({ goBack: jest.fn() }),
}));

const mockInquiry = { mutate: jest.fn(), isPending: false };
jest.mock('@/features/transfer/hooks/useTransferData', () => ({
  useBanks: () => ({ data: [{ bankCode: '009', bankName: 'BNI', isHomeBank: true }] }),
  useInquiryMutation: () => mockInquiry,
}));

async function renderScreen() {
  const navigation = { navigate: jest.fn(), goBack: jest.fn() };
  const props = {
    navigation,
    route: { key: 'n', name: 'NewRecipient', params: undefined },
  } as unknown as Parameters<typeof NewRecipientScreen>[0];
  await render(<NewRecipientScreen {...props} />);
  return { navigation };
}

describe('NewRecipientScreen', () => {
  let user: ReturnType<typeof userEvent.setup>;
  beforeEach(() => {
    user = userEvent.setup();
    mockInquiry.mutate.mockReset();
  });

  it('enables Lanjut only after a full account number is typed, then checks it', async () => {
    await renderScreen();
    const next = screen.getByRole('button', { name: 'Lanjut' });
    expect(next).toBeDisabled();

    await user.type(screen.getByLabelText('Nomor rekening'), '2000000001');
    expect(next).toBeEnabled();

    await user.press(next);
    expect(mockInquiry.mutate).toHaveBeenCalledWith(
      { type: 'ACCOUNT', bankCode: '009', accountNumber: '2000000001', transferMethod: 'BI_FAST' },
      expect.anything()
    );
  });

  it('shows the backend message and stays on the screen when the account is not found', async () => {
    const { navigation } = await renderScreen();
    await user.type(screen.getByLabelText('Nomor rekening'), '9999999999');
    await user.press(screen.getByRole('button', { name: 'Lanjut' }));

    const [, opts] = mockInquiry.mutate.mock.calls[0] as [
      unknown,
      { onError: (e: unknown) => void },
    ];
    await act(async () =>
      opts.onError(new ApiClientError('Rekening tujuan tidak ditemukan.', 404, 'NOT_FOUND'))
    );

    expect(await screen.findByText('Rekening tujuan tidak ditemukan.')).toBeOnTheScreen();
    expect(navigation.navigate).not.toHaveBeenCalled();
  });
});
