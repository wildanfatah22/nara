import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import { DraftSlip } from '@/features/assistant/components/cards/DraftSlip';

jest.mock('@/components', () => jest.requireActual('../../transfer/__tests__/componentsMock'));

async function renderSlip(props: { isDone?: boolean; expiresAt?: number }) {
  const onPressCta = jest.fn();
  await render(
    <DraftSlip
      heading="Draf transfer siap"
      headingNote="Cek dulu, transfer baru jalan setelah PIN."
      doneHeading="Transfer selesai"
      title="SITI RAHMAWATI"
      subtitle="BNI 2000000001"
      amount="Rp200.000"
      rows={[{ label: 'Total dipotong', value: 'Rp200.000', emphasis: true }]}
      ctaLabel="Lanjut ke Konfirmasi"
      onPressCta={onPressCta}
      {...props}
    />
  );
  return { onPressCta };
}

// A fresh userEvent per test, as in RNTL v14: presses go through the full press-in/press-out cycle.
let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  user = userEvent.setup();
});

describe('DraftSlip', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('opens the confirmation while the draft is still valid', async () => {
    const { onPressCta } = await renderSlip({ expiresAt: Date.now() + 60_000 });
    expect(screen.getByText('Butuh PIN')).toBeTruthy();
    await user.press(screen.getByText('Lanjut ke Konfirmasi'));
    expect(onPressCta).toHaveBeenCalledTimes(1);
  });

  it('locks a draft that was already executed', async () => {
    await renderSlip({ isDone: true, expiresAt: Date.now() - 1 });
    expect(screen.getByText('Transfer selesai')).toBeTruthy();
    expect(screen.getByText('Selesai')).toBeTruthy();
    expect(screen.queryByText('Lanjut ke Konfirmasi')).toBeNull();
  });

  it('locks a draft whose five minutes are up', async () => {
    await renderSlip({ expiresAt: Date.now() - 1 });
    expect(screen.getByText('Kedaluwarsa')).toBeTruthy();
    expect(screen.queryByText('Lanjut ke Konfirmasi')).toBeNull();
  });

  it('turns expired by itself when the time runs out', async () => {
    jest.useFakeTimers({ now: Date.parse('2026-12-22T10:00:00.000Z') });
    await renderSlip({ expiresAt: Date.now() + 1000 });
    expect(screen.getByText('Lanjut ke Konfirmasi')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(1000);
    });

    expect(screen.getByText('Kedaluwarsa')).toBeTruthy();
    expect(screen.queryByText('Lanjut ke Konfirmasi')).toBeNull();
  });
});
