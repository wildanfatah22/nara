import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { SegmentedPillTabs } from '@/components/molecules/SegmentedPillTabs';
import { SettingToggleRow } from '@/components/molecules/SettingToggleRow';
import { ScreenHeader } from '@/components/molecules/ScreenHeader';
import { ComingSoonModal } from '@/components/organisms/ComingSoonModal';
import { OfflineBanner } from '@/components/organisms/OfflineBanner';
import { useUiStore } from '@/store/uiStore';

const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => ({ goBack: mockGoBack }),
}));
let mockConnected: boolean | null = true;
jest.mock('@react-native-community/netinfo', () => ({
  useNetInfo: () => ({ isConnected: mockConnected }),
}));

let user: ReturnType<typeof userEvent.setup>;
beforeEach(() => {
  user = userEvent.setup();
  mockGoBack.mockClear();
});

describe('SegmentedPillTabs', () => {
  it('marks the active tab and reports the tapped one', async () => {
    const onChange = jest.fn();
    await render(
      <SegmentedPillTabs
        options={[
          { key: 'INSIGHT', label: 'Insight' },
          { key: 'TRANSAKSI', label: 'Transaksi' },
        ]}
        value="TRANSAKSI"
        onChange={onChange}
      />
    );
    expect(screen.getByRole('tab', { name: 'Transaksi' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Insight' })).not.toBeSelected();

    await user.press(screen.getByRole('tab', { name: 'Insight' }));
    expect(onChange).toHaveBeenCalledWith('INSIGHT');
  });
});

describe('SettingToggleRow', () => {
  it('shows its title and subtitle and flips the switch', async () => {
    const onValueChange = jest.fn();
    await render(
      <SettingToggleRow
        title="Mode Aman Bagikan"
        subtitle="Nominal disembunyikan"
        value={false}
        onValueChange={onValueChange}
      />
    );
    expect(screen.getByText('Nominal disembunyikan')).toBeOnTheScreen();
    // userEvent has no gesture for Switch (it has no onPress), so fire its own valueChange event.
    await fireEvent(screen.getByRole('switch'), 'valueChange', true);
    expect(onValueChange).toHaveBeenCalledWith(true);
  });
});

describe('ScreenHeader', () => {
  it('goes back through navigation unless a custom back is given', async () => {
    await render(<ScreenHeader title="Lokasi BNI" />);
    expect(screen.getByText('Lokasi BNI')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Kembali' }));
    expect(mockGoBack).toHaveBeenCalledTimes(1);

    const onBack = jest.fn();
    await render(<ScreenHeader title="Konfirmasi" onBack={onBack} />);
    await user.press(screen.getByRole('button', { name: 'Kembali' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });
});

describe('ComingSoonModal', () => {
  it('opens for a feature outside the MVP and closes on Oke', async () => {
    await render(<ComingSoonModal />);
    expect(screen.queryByText(/Segera Hadir/)).toBeNull();

    await act(async () => useUiStore.getState().openComingSoon('Lifestyle'));
    expect(screen.getByText('Lifestyle — Segera Hadir')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Oke, Mengerti' }));
    expect(useUiStore.getState().comingSoonTitle).toBeNull();
  });
});

describe('OfflineBanner', () => {
  it('appears while offline and says so with a toast when back online', async () => {
    mockConnected = false;
    await render(<OfflineBanner />);
    expect(screen.getByText(/Kamu sedang offline/)).toBeOnTheScreen();

    mockConnected = true;
    await screen.rerender(<OfflineBanner />);
    expect(screen.queryByText(/Kamu sedang offline/)).toBeNull();
    expect(useUiStore.getState().toast?.message).toBe('Kamu kembali online.');
  });
});
