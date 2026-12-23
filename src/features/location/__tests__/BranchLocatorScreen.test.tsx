import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Linking } from 'react-native';
import { render, screen, userEvent } from '@testing-library/react-native';
import { BranchLocatorScreen } from '@/features/location/screens/BranchLocatorScreen';
import type { LocationState } from '@/features/location/hooks/useUserLocation';

jest.mock('@/components', () => jest.requireActual('@/features/transfer/__tests__/componentsMock'));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => ({ goBack: jest.fn() }),
}));
// The real map is a WebView, which does not exist under Jest.
jest.mock('@/features/location/components/LeafletMap', () => ({ LeafletMap: () => null }));

const MONAS = { lat: -6.1754, lng: 106.8272 };
const mockLocations = [
  {
    id: 'b1',
    name: 'BNI Kantor Cabang Thamrin',
    type: 'BRANCH',
    address: 'Jl. M.H. Thamrin, Jakarta Pusat',
    lat: -6.1937,
    lng: 106.8228,
    hours: 'Senin-Jumat 08.00-15.00 WIB',
  },
  {
    id: 'a1',
    name: 'ATM BNI Stasiun Gambir',
    type: 'ATM',
    address: 'Stasiun Gambir, Jakarta Pusat',
    lat: -6.1766,
    lng: 106.8306,
    hours: '24 jam',
  },
  {
    id: 'g1',
    name: 'Agen46 Cikini',
    type: 'AGEN46',
    address: 'Jl. Cikini Raya, Jakarta Pusat',
    lat: -6.1909,
    lng: 106.8396,
    hours: 'Setiap hari 07.00-21.00 WIB',
  },
];
jest.mock('@/features/location/hooks/useBranchLocations', () => ({
  useBranchLocations: () => ({ status: 'ready', locations: mockLocations, retry: jest.fn() }),
}));

const mockLocation = {
  state: 'ask' as LocationState,
  position: MONAS,
  request: jest.fn(),
  skip: jest.fn(),
};
jest.mock('@/features/location/hooks/useUserLocation', () => ({
  useUserLocation: () => mockLocation,
}));

describe('BranchLocatorScreen', () => {
  let user: ReturnType<typeof userEvent.setup>;
  beforeEach(() => {
    user = userEvent.setup();
    mockLocation.state = 'ask';
    mockLocation.request.mockReset();
    mockLocation.skip.mockReset();
  });

  it('explains why before asking for location, and can be skipped', async () => {
    await render(<BranchLocatorScreen />);
    expect(screen.getByText(/tidak dikirim ke server/)).toBeOnTheScreen();

    await user.press(screen.getByText('Nanti saja'));
    expect(mockLocation.skip).toHaveBeenCalledTimes(1);

    await user.press(screen.getByText('Izinkan lokasi'));
    expect(mockLocation.request).toHaveBeenCalledTimes(1);
  });

  it('lists the nearest first and filters by category', async () => {
    mockLocation.state = 'fallback';
    await render(<BranchLocatorScreen />);
    const names = screen
      .getAllByText(/^(BNI Kantor|ATM BNI|Agen46 [A-Z])/)
      .map((n) => n.props.children);
    expect(names).toEqual(['ATM BNI Stasiun Gambir', 'BNI Kantor Cabang Thamrin', 'Agen46 Cikini']);

    await user.press(screen.getByText('ATM'));
    expect(screen.getByText('ATM BNI Stasiun Gambir')).toBeOnTheScreen();
    expect(screen.queryByText('Agen46 Cikini')).toBeNull();
    expect(screen.queryByText('BNI Kantor Cabang Thamrin')).toBeNull();
  });

  it('opens the detail card and the route in the maps app', async () => {
    mockLocation.state = 'granted';
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(<BranchLocatorScreen />);

    await user.press(screen.getByText('Agen46 Cikini'));
    expect(screen.getByText('Jl. Cikini Raya, Jakarta Pusat')).toBeOnTheScreen();

    await user.press(screen.getByText('Buka Rute'));
    expect(openURL).toHaveBeenCalledWith(
      'https://www.google.com/maps/dir/?api=1&destination=-6.1909,106.8396'
    );
  });
});
