import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { ENV, resolveRuntimeApiBaseUrl } from '@/config/env';
import { stripContentTypeForFormData } from '@/features/assistant/utils/voiceErrorMapper';
import { createRequestId } from '@/utils/apiBaseUrl';
import { secureStorage } from '@/utils/secureStorage';
import {
  REFRESHABLE_CODES,
  SESSION_TERMINATING_CODES,
  parseApiErrorBody,
} from './errorCodes';
import { ApiClientError, type ApiResponse, type RefreshTokenData } from './types';

declare const __DEV__: boolean | undefined;

const REQUEST_TIMEOUT_MS = 15000;

type TokenProvider = {
  getAccessToken: () => Promise<string | null>;
  getRefreshToken: () => Promise<string | null>;
  onTokensRefreshed: (accessToken: string, refreshToken: string) => Promise<void>;
  onUnauthorized: () => Promise<void>;
};

type RetriableRequestConfig = InternalAxiosRequestConfig & { _retry?: boolean };

let tokenProvider: TokenProvider | null = null;

export function registerApiTokenProvider(provider: TokenProvider): void {
  tokenProvider = provider;
}

/**
 * Routes the backend treats as public. A Bearer header is never attached here: nara-services
 * validates any Bearer it receives, so a stale token would make login/refresh fail with 401.
 */
const PUBLIC_PATHS = ['/auth/login', '/auth/biometric', '/auth/refresh', '/promos'] as const;

/** Auth routes that must never trigger the refresh-and-retry flow. */
const AUTH_NO_RETRY_PATHS = [
  '/auth/login',
  '/auth/biometric',
  '/auth/refresh',
  '/auth/logout',
] as const;

function pathOf(url: string | undefined): string {
  return (url ?? '').split('?')[0] ?? '';
}

function isPublicPath(url: string | undefined): boolean {
  const path = pathOf(url);
  // `/auth/biometric/enroll` needs the token, so match `/auth/biometric` exactly.
  return PUBLIC_PATHS.some((publicPath) => path === publicPath || path.endsWith(publicPath));
}

function isAuthNoRetryPath(url: string | undefined): boolean {
  const path = pathOf(url);
  return AUTH_NO_RETRY_PATHS.some((authPath) => path.startsWith(authPath));
}

export const httpClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    'X-App-Version': ENV.APP_VERSION,
  },
});

httpClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  // Re-evaluate the runtime Metro host if the initial boot fell back to localhost.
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

  if (!config.headers['X-Device-Id']) {
    config.headers['X-Device-Id'] = await secureStorage.getOrCreateDeviceId();
  }
  if (!config.headers['X-Request-Id']) {
    config.headers['X-Request-Id'] = createRequestId();
  }

  if (tokenProvider && !isPublicPath(config.url)) {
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
    if (err.code === AxiosError.ECONNABORTED || err.code === AxiosError.ETIMEDOUT) {
      return new ApiClientError(
        'Server butuh waktu terlalu lama untuk merespons. Coba lagi, ya.',
        0,
        'TIMEOUT'
      );
    }
    return new ApiClientError(
      'Koneksi terputus. Periksa jaringan internet kamu.',
      0,
      'NETWORK_ERROR'
    );
  }

  const { code, message, details } = parseApiErrorBody(err.response.data);
  return new ApiClientError(message, err.response.status, code, details);
}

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

/**
 * Exchanges the refresh token once, shared by every request that failed at the same time.
 * The backend rotates sessions and treats a reused refresh token as replay (revoking all
 * sessions), so two parallel refreshes must never happen.
 */
function refreshAccessTokenOnce(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = await tokenProvider?.getRefreshToken();
      if (!refreshToken) return null;

      const deviceId = await secureStorage.getOrCreateDeviceId();
      const res = await axios.post<ApiResponse<RefreshTokenData>>(
        `${resolveRuntimeApiBaseUrl()}/auth/refresh`,
        { refreshToken },
        {
          timeout: REQUEST_TIMEOUT_MS,
          headers: { 'X-App-Version': ENV.APP_VERSION, 'X-Device-Id': deviceId },
        }
      );
      const tokens = res.data.data;
      if (!tokens) return null;
      await tokenProvider?.onTokensRefreshed(tokens.accessToken, tokens.refreshToken);
      return tokens.accessToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiResponse<unknown>>) => {
    const apiError = normalizeAxiosError(error);
    const originalRequest = error.config as RetriableRequestConfig | undefined;

    if (!tokenProvider || !originalRequest || isAuthNoRetryPath(originalRequest.url)) {
      return Promise.reject(apiError);
    }

    if (SESSION_TERMINATING_CODES.has(apiError.code)) {
      await handleUnauthorizedOnce();
      return Promise.reject(apiError);
    }

    const shouldRefresh =
      apiError.status === 401 && REFRESHABLE_CODES.has(apiError.code) && !originalRequest._retry;

    if (shouldRefresh) {
      originalRequest._retry = true;
      try {
        const newToken = await refreshAccessTokenOnce();
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return httpClient(originalRequest);
        }
      } catch {
        // Refresh failed (expired, replayed or network): fall through to local logout.
      }
      await handleUnauthorizedOnce();
    }

    return Promise.reject(apiError);
  }
);
