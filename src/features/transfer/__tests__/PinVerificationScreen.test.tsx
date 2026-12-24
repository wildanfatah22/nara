import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import { PinVerificationScreen } from '@/features/transfer/screens/PinVerificationScreen';
import { ApiClientError } from '@/services/api/types';
import { useAssistantChatStore } from '@/store/assistantChatStore';
import { makeDraft, receipt } from './transferFixtures';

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

function setup(draft = makeDraft()) {
  const navigation = { replace: jest.fn(), popToTop: jest.fn(), goBack: jest.fn() };
  const props = {
    navigation,
    route: { key: 'pin', name: 'PinVerification', params: { draft, idempotencyKey: 'idem-test' } },
  } as unknown as Parameters<typeof PinVerificationScreen>[0];
  return { navigation, props };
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

describe('PinVerificationScreen', () => {
  beforeEach(() => {
    mockTransfer.mutate.mockReset();
    mockTransfer.isPending = false;
  });

  it('sends the PIN once, with the confirmation idempotency key', async () => {
    const { props } = setup();
    await render(<PinVerificationScreen {...props} />);
    await typePin('123456');

    expect(mockTransfer.mutate).toHaveBeenCalledTimes(1);
    expect(mockTransfer.mutate.mock.calls[0][0]).toMatchObject({
      idempotencyKey: 'idem-test',
      payload: { pin: '123456', inquiryToken: 'inq_test', amount: 200_000 },
    });
  });

  it('ignores digits while the transaction is still being sent', async () => {
    mockTransfer.isPending = true;
    const { props } = setup();
    await render(<PinVerificationScreen {...props} />);
    await typePin('123456');

    expect(mockTransfer.mutate).not.toHaveBeenCalled();
  });

  it('does not send the PIN when the draft has expired', async () => {
    const { props } = setup(makeDraft(-1));
    await render(<PinVerificationScreen {...props} />);
    await typePin('123456');

    expect(mockTransfer.mutate).not.toHaveBeenCalled();
    expect(screen.getByText('Sesi konfirmasi habis')).toBeTruthy();
  });

  it('shows the locked sheet when the PIN gets locked', async () => {
    const { props } = setup();
    await render(<PinVerificationScreen {...props} />);
    await typePin('000000');

    const { onError } = mockTransfer.mutate.mock.calls[0][1];
    await act(async () => onError(new ApiClientError('PIN kamu terkunci.', 423, 'PIN_LOCKED')));

    expect(screen.getByText('PIN kamu terkunci.')).toBeTruthy();
  });

  it('empties the dots after a wrong PIN so the next one can be typed straight away', async () => {
    const { props } = setup();
    await render(<PinVerificationScreen {...props} />);
    await typePin('111111');

    const { onError } = mockTransfer.mutate.mock.calls[0][1];
    await act(async () =>
      onError(new ApiClientError('PIN salah. Sisa 2 percobaan.', 401, 'INVALID_PIN'))
    );
    await typePin('123456');

    expect(mockTransfer.mutate).toHaveBeenCalledTimes(2);
    expect(mockTransfer.mutate.mock.calls[1][0]).toMatchObject({ payload: { pin: '123456' } });
  });

  it('replaces the PIN screen with the receipt after success', async () => {
    const { navigation, props } = setup();
    await render(<PinVerificationScreen {...props} />);
    await typePin('123456');

    const { onSuccess } = mockTransfer.mutate.mock.calls[0][1];
    await act(async () => onSuccess(receipt));

    expect(navigation.replace).toHaveBeenCalledWith(
      'TransferSuccess',
      expect.objectContaining({ receipt, bankCode: '009' })
    );
  });

  it('notes the success in the NARA chat only for drafts started there', async () => {
    const card = {
      id: 'msg_card',
      sender: 'ASSISTANT' as const,
      text: 'Draf siap',
      response: {
        intentId: 'intent_card',
        intentType: 'TRANSFER_INTENT' as const,
        replyText: 'Draf siap',
        payload: null,
      },
    };
    useAssistantChatStore.getState().resetChat();
    useAssistantChatStore.setState({ messages: [card] });

    for (const fromChat of [false, true]) {
      const { props } = setup({
        ...makeDraft(),
        fromChat,
        assistantContext: { intentId: 'intent_card', kind: 'TRANSFER' },
      });
      await render(<PinVerificationScreen {...props} />);
      await typePin('123456');
      const { onSuccess } = mockTransfer.mutate.mock.calls.at(-1)![1];
      await act(async () => onSuccess(receipt));
    }

    const [draftCard, ...notes] = useAssistantChatStore.getState().messages;
    expect(draftCard.draftDone).toBe(true);
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({ tone: 'success', sender: 'ASSISTANT' });
    expect(notes[0].text).toMatch(/^Transfer Rp.+ berhasil\. Bukti ada di riwayat\.$/);
  });
});
