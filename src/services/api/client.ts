import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { ENV, resolveRuntimeApiBaseUrl } from '@/config/env';
import { stripContentTypeForFormData } from '@/features/assistant/utils/voiceErrorMapper';
import { createRequestId } from '@/utils/apiBaseUrl';
import { secureStorage } from '@/utils/secureStorage';
import { ApiClientError, type ApiErrorCode, type ApiResponse } from './types';

declare const __DEV__: boolean | undefined;

type TokenProvider = {
  getAccessToken: () => Promise<string | null>;
  getRefreshToken: () => Promise<string | null>;
  onTokensRefreshed: (accessToken: string, refreshToken: string) => Promise<void>;
  onUnauthorized: () => Promise<void>;
};

let tokenProvider: TokenProvider | null = null;

export function registerApiTokenProvider(provider: TokenProvider): void {
  tokenProvider = provider;
}

export const httpClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'X-App-Version': ENV.APP_VERSION,
  },
});

httpClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  // Re-evaluate runtime Metro host if initial boot fell back to localhost
  if (!config.baseURL || config.baseURL.includes('localhost')) {
    const resolved = resolveRuntimeApiBaseUrl();
    if (!resolved.includes('localhost')) {
      config.baseURL = resolved;
      httpClient.defaults.baseURL = resolved;
    }
  }
  stripContentTypeForFormData(
    config.data,
    config.headers as { delete?: (name: string) => unknown; [key: string]: unknown }
  );
  const deviceId = await secureStorage.getOrCreateDeviceId();
  if (!config.headers['X-Device-Id']) {
    config.headers['X-Device-Id'] = deviceId;
  }
  if (!config.headers['X-Request-Id']) {
    config.headers['X-Request-Id'] = createRequestId();
  }
  if (tokenProvider) {
    const token = await tokenProvider.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

function normalizeAxiosError(err: AxiosError<ApiResponse<unknown>>): ApiClientError {
  if (!err.response) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn(
        '[NARA Network Error]',
        err.config?.baseURL ?? ENV.API_BASE_URL,
        err.config?.url ?? '',
        err.message
      );
    }
    return new ApiClientError(
      'Koneksi terputus. Periksa jaringan internet kamu.',
      0,
      'NETWORK_ERROR'
    );
  }
  const status = err.response.status;
  const body = err.response.data;
  const code: ApiErrorCode = body?.error?.code ?? 'UNKNOWN_ERROR';
  const message = body?.message || 'Terjadi kesalahan pada sistem. Coba lagi nanti.';
  return new ApiClientError(message, status, code, body?.error?.details);
}

const AUTH_NO_RETRY_PATHS = [
  '/auth/login',
  '/auth/biometric',
  '/auth/refresh',
  '/auth/logout',
] as const;

let refreshPromise: Promise<string | null> | null = null;
let unauthorizedPromise: Promise<void> | null = null;

async function handleUnauthorizedOnce(): Promise<void> {
  if (!tokenProvider) return;
  if (!unauthorizedPromise) {
    unauthorizedPromise = Promise.resolve(tokenProvider.onUnauthorized()).finally(() => {
      unauthorizedPromise = null;
    });
  }
  await unauthorizedPromise;
}

httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiResponse<unknown>>) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    const apiCode = error.response?.data?.error?.code;
    const isAuthEndpoint = AUTH_NO_RETRY_PATHS.some((path) =>
      originalRequest?.url?.includes(path)
    );
    const isTokenExpired =
      error.response?.status === 401 &&
      (apiCode === 'TOKEN_EXPIRED' || apiCode === 'UNAUTHORIZED') &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint;

    if (isTokenExpired && tokenProvider) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = (async () => {
            const rt = await tokenProvider?.getRefreshToken();
            if (!rt) return null;
            const deviceId = await secureStorage.getOrCreateDeviceId();
            const baseUrl = resolveRuntimeApiBaseUrl();
            const res = await axios.post<
              ApiResponse<{ accessToken: string; refreshToken: string }>
            >(
              `${baseUrl}/auth/refresh`,
              { refreshToken: rt },
              {
                headers: {
                  'X-App-Version': ENV.APP_VERSION,
                  'X-Device-Id': deviceId,
                },
              }
            );
            const { accessToken, refreshToken } = res.data.data;
            await tokenProvider?.onTokensRefreshed(accessToken, refreshToken);
            return accessToken;
          })().finally(() => {
            refreshPromise = null;
          });
        }

        const newToken = await refreshPromise;
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return httpClient(originalRequest);
        }
        await handleUnauthorizedOnce();
      } catch {
        await handleUnauthorizedOnce();
      }
    }

    return Promise.reject(normalizeAxiosError(error));
  }
);
