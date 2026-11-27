import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { ENV } from '@/config/env';
import { ApiClientError, type ApiErrorCode, type ApiResponse } from './types';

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

let refreshPromise: Promise<string | null> | null = null;

httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiResponse<unknown>>) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    const apiCode = error.response?.data?.error?.code;
    const isTokenExpired =
      error.response?.status === 401 &&
      (apiCode === 'TOKEN_EXPIRED' || apiCode === 'UNAUTHORIZED') &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh');

    if (isTokenExpired && tokenProvider) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = (async () => {
            const rt = await tokenProvider?.getRefreshToken();
            if (!rt) return null;
            const res = await axios.post<
              ApiResponse<{ accessToken: string; refreshToken: string }>
            >(`${ENV.API_BASE_URL}/auth/refresh`, { refreshToken: rt });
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
      } catch {
        await tokenProvider.onUnauthorized();
      }
    }

    return Promise.reject(normalizeAxiosError(error));
  }
);
