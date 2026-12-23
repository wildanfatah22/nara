import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { PrimaryButton } from '@/components/atoms/PrimaryButton';

// A fresh userEvent per test, as in RNTL v14: presses go through the full press-in/press-out cycle.
let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  user = userEvent.setup();
});

describe('PrimaryButton', () => {
  it('runs onPress when enabled', async () => {
    const onPress = jest.fn();
    await render(<PrimaryButton label="Lanjut" onPress={onPress} />);

    await user.press(screen.getByRole('button', { name: 'Lanjut' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('ignores presses when disabled, e.g. before the amount is valid', async () => {
    const onPress = jest.fn();
    await render(<PrimaryButton label="Top-up Sekarang" onPress={onPress} disabled />);

    await user.press(screen.getByText('Top-up Sekarang'));
    expect(onPress).not.toHaveBeenCalled();
  });
});
