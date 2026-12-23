import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { ChatComposer } from '@/features/assistant/components/ChatComposer';

async function renderComposer(isBusy = false) {
  const onSend = jest.fn();
  const onPressVoice = jest.fn();
  await render(
    <ChatComposer bottomInset={0} isBusy={isBusy} onSend={onSend} onPressVoice={onPressVoice} />
  );
  return { onSend, onPressVoice };
}

describe('ChatComposer', () => {
  let user: ReturnType<typeof userEvent.setup>;
  beforeEach(() => {
    user = userEvent.setup();
  });

  it('starts as a mic button that opens voice input', async () => {
    const { onPressVoice, onSend } = await renderComposer();
    await user.press(screen.getByRole('button', { name: 'Rekam pesan suara' }));
    expect(onPressVoice).toHaveBeenCalledTimes(1);
    expect(onSend).not.toHaveBeenCalled();
  });

  it('turns into a send button, sends the trimmed text and clears the field', async () => {
    const { onSend } = await renderComposer();
    const input = screen.getByLabelText('Pesan untuk NARA');
    await user.type(input, '  transfer 50rb ke Siti  ');

    await user.press(screen.getByRole('button', { name: 'Kirim pesan' }));
    expect(onSend).toHaveBeenCalledWith('transfer 50rb ke Siti');
    expect(input.props.value).toBe('');
  });

  it('treats spaces only as empty', async () => {
    await renderComposer();
    await user.type(screen.getByLabelText('Pesan untuk NARA'), '   ');
    expect(screen.getByRole('button', { name: 'Rekam pesan suara' })).toBeOnTheScreen();
  });

  it('does not send while NARA is still answering', async () => {
    const { onSend } = await renderComposer(true);
    await user.type(screen.getByLabelText('Pesan untuk NARA'), 'cek saldo');
    await user.press(screen.getByRole('button', { name: 'Kirim pesan' }));
    expect(onSend).not.toHaveBeenCalled();
  });

  it('warns when the message gets close to the 500-character limit', async () => {
    await renderComposer();
    await user.paste(screen.getByLabelText('Pesan untuk NARA'), 'a'.repeat(460));
    expect(screen.getByText('Sisa 40 karakter')).toBeOnTheScreen();
  });
});
