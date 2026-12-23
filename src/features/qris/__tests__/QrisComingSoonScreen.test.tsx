import React from 'react';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { QrisComingSoonScreen } from '@/features/qris/screens/QrisComingSoonScreen';
import { useUiStore } from '@/store/uiStore';

type Props = Parameters<typeof QrisComingSoonScreen>[0];

function renderGuard(canGoBack: boolean) {
  const navigation = {
    canGoBack: jest.fn(() => canGoBack),
    goBack: jest.fn(),
    navigate: jest.fn(),
  };
  const props = {
    navigation,
    route: { key: 'q', name: 'QrisScanner', params: undefined },
  } as unknown as Props;
  return { navigation, view: render(<QrisComingSoonScreen {...props} />) };
}

describe('QrisComingSoonScreen', () => {
  beforeEach(() => {
    useUiStore.setState({ comingSoonTitle: null });
  });

  it('shows "Segera Hadir" for QRIS and returns to the previous screen', async () => {
    const { navigation, view } = renderGuard(true);
    await view;

    expect(useUiStore.getState().comingSoonTitle).toBe('QRIS');
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
    expect(navigation.navigate).not.toHaveBeenCalled();
  });

  it('falls back to the Dashboard when opened straight from the widget link', async () => {
    const { navigation, view } = renderGuard(false);
    await view;

    expect(useUiStore.getState().comingSoonTitle).toBe('QRIS');
    expect(navigation.navigate).toHaveBeenCalledWith('Dashboard');
  });
});
