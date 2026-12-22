import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { PrimaryButton } from '@/components/atoms/PrimaryButton';

describe('PrimaryButton', () => {
  it('runs onPress when enabled', async () => {
    const onPress = jest.fn();
    await render(<PrimaryButton label="Lanjut" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Lanjut' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('ignores presses when disabled, e.g. before the amount is valid', async () => {
    const onPress = jest.fn();
    await render(<PrimaryButton label="Top-up Sekarang" onPress={onPress} disabled />);

    await fireEvent.press(screen.getByText('Top-up Sekarang'));
    expect(onPress).not.toHaveBeenCalled();
  });
});
