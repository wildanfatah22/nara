import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { AuthLoginModal } from '@/features/auth/screens/AuthLoginModal';
import { ApiClientError } from '@/services/api/types';
import { useAuthStore } from '@/store/authStore';

jest.mock('@/components', () => jest.requireActual('@/features/transfer/__tests__/componentsMock'));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => ({ goBack: jest.fn() }),
}));
jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY',
    setItemAsync: jest.fn(async (key: string, value: string) => void store.set(key, value)),
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    deleteItemAsync: jest.fn(async (key: string) => void store.delete(key)),
  };
});
const mockLogin = jest.fn<(body: unknown) => Promise<unknown>>();
jest.mock('@/services', () => ({ apiService: { login: (body: unknown) => mockLogin(body) } }));
jest.mock('@/features/auth/hooks/useBiometricLogin', () => ({
  useBiometricLogin: () => ({ isAvailable: false, isBusy: false, loginWithBiometric: jest.fn() }),
}));
jest.mock('@/features/auth/utils/biometricPrompt', () => ({ isBiometricReady: async () => false }));
jest.mock('@/hooks/useScreenCaptureGuard', () => ({ useScreenCaptureGuard: () => {} }));
jest.mock('@/widget/widgetStore', () => ({ clearWidgetSnapshot: jest.fn(async () => {}) }));

const props = {
  navigation: { goBack: jest.fn() },
  route: { key: 'l', name: 'AuthLogin', params: undefined },
} as unknown as Parameters<typeof AuthLoginModal>[0];

describe('AuthLoginModal', () => {
  let user: ReturnType<typeof userEvent.setup>;
  beforeEach(() => {
    user = userEvent.setup();
    mockLogin.mockReset();
    useAuthStore.setState({ isAuthenticated: false, user: null });
  });

  it('keeps Login disabled until all 6 digits are typed', async () => {
    await render(<AuthLoginModal {...props} />);
    const login = screen.getByRole('button', { name: 'Login' });
    expect(login).toBeDisabled();

    await user.type(screen.getByLabelText('Password'), '12345');
    expect(login).toBeDisabled();
    await user.type(screen.getByLabelText('Password'), '6');
    expect(login).toBeEnabled();
  });

  it('logs in with the password sent as pin and opens the session', async () => {
    mockLogin.mockResolvedValueOnce({
      accessToken: 'access-abc',
      refreshToken: 'refresh-xyz',
      user: { id: 'usr_01', name: 'Nara Demo' },
    });
    await render(<AuthLoginModal {...props} />);

    await user.type(screen.getByLabelText('Password'), '123456');
    await user.press(screen.getByRole('button', { name: 'Login' }));

    expect(mockLogin).toHaveBeenCalledWith(
      expect.objectContaining({ pin: '123456', deviceId: expect.any(String) })
    );
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });

  it('shows a friendly message and empties the field on a wrong password', async () => {
    mockLogin.mockRejectedValueOnce(
      new ApiClientError('Invalid credentials', 401, 'INVALID_CREDENTIALS')
    );
    await render(<AuthLoginModal {...props} />);

    await user.type(screen.getByLabelText('Password'), '000000');
    await user.press(screen.getByRole('button', { name: 'Login' }));

    expect(
      await screen.findByText('Password salah. Periksa lagi lalu coba kembali.')
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Password').props.value).toBe('');
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('tells the user the account is locked for 15 minutes after too many tries', async () => {
    mockLogin.mockRejectedValueOnce(new ApiClientError('Locked', 423, 'PIN_LOCKED'));
    await render(<AuthLoginModal {...props} />);

    await user.type(screen.getByLabelText('Password'), '000000');
    await user.press(screen.getByRole('button', { name: 'Login' }));

    expect(
      await screen.findByText(/dikunci sementara, coba lagi dalam 15 menit/)
    ).toBeOnTheScreen();
  });
});
