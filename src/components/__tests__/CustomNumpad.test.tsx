import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { CustomNumpad } from '@/components/molecules/CustomNumpad';

describe('CustomNumpad', () => {
  it('sends digits, backspace and done', async () => {
    const onDigit = jest.fn();
    const onBackspace = jest.fn();
    const onDone = jest.fn();
    await render(<CustomNumpad onDigit={onDigit} onBackspace={onBackspace} onDone={onDone} />);

    await fireEvent.press(screen.getByText('5'));
    await fireEvent.press(screen.getByText('000'));
    await fireEvent.press(screen.getByLabelText('Hapus'));
    await fireEvent.press(screen.getByText('Selesai'));

    expect(onDigit.mock.calls).toEqual([['5'], ['000']]);
    expect(onBackspace).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('hides 000 for inputs like the PIN', async () => {
    await render(
      <CustomNumpad onDigit={jest.fn()} onBackspace={jest.fn()} showTripleZero={false} />
    );

    expect(screen.queryByText('000')).toBeNull();
    expect(screen.queryByText('Selesai')).toBeNull();
  });
});
