import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

import { useNetworkStore } from '../store/networkStore';
import { TokenPair } from '../types/api';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from './tokenStorage';

const DEFAULT_DEV_API_URL = 'http://localhost:8000/api/v1';
const REQUEST_TIMEOUT_MS = 60_000;
const SLOW_REQUEST_THRESHOLD_MS = 4_000;

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^0\.0\.0\.0$/,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
];

export interface ApiUrlValidationResult {
  baseUrl: string;
  error: string | null;
}

export function validateApiBaseUrl(
  rawUrl: string | undefined,
  isDev: boolean,
): ApiUrlValidationResult {
  const trimmed = (rawUrl ?? '').trim().replace(/\/+$/, '');

  if (!trimmed) {
    if (isDev) {
      return { baseUrl: DEFAULT_DEV_API_URL, error: null };
    }
    return {
      baseUrl: '',
      error:
        'App configuration error: EXPO_PUBLIC_API_URL is missing for this release build.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      baseUrl: '',
      error: `App configuration error: Invalid API URL "${trimmed}".`,
    };
  }

  if (!isDev) {
    if (parsed.protocol !== 'https:') {
      return {
        baseUrl: '',
        error:
          'App configuration error: Release builds require an HTTPS backend URL.',
      };
    }
    if (PRIVATE_HOST_PATTERNS.some((re) => re.test(parsed.hostname))) {
      return {
        baseUrl: '',
        error:
          'App configuration error: Release builds cannot use localhost or private LAN addresses.',
      };
    }
  }

  return { baseUrl: trimmed, error: null };
}

const resolved = validateApiBaseUrl(process.env.EXPO_PUBLIC_API_URL, __DEV__);

export const API_BASE_URL = resolved.baseUrl;
export const API_CONFIG_ERROR = resolved.error;

export const apiClient = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

const refreshClient = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

type TrackedConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
  _slowTimer?: ReturnType<typeof setTimeout>;
  _markedSlow?: boolean;
};

const AUTH_SKIP_PATHS = [
  '/auth/login/',
  '/auth/register/',
  '/auth/refresh/',
  '/auth/password-reset/',
  '/auth/password-reset-confirm/',
  '/health/',
];

let onSessionExpired: (() => void) | null = null;
let refreshInFlight: Promise<'ok' | 'invalid' | 'transient'> | null = null;
let lastRefreshedAccessToken: string | null = null;

export function setSessionExpiredHandler(handler: () => void): void {
  onSessionExpired = handler;
}

function clearSlowTimer(config: TrackedConfig | undefined): void {
  if (!config) return;
  if (config._slowTimer) {
    clearTimeout(config._slowTimer);
    config._slowTimer = undefined;
  }
  if (config._markedSlow) {
    config._markedSlow = false;
    useNetworkStore.getState().decrementSlow();
  }
}

async function rotateAccessToken(): Promise<'ok' | 'invalid' | 'transient'> {
  const refresh = await getRefreshToken();
  if (!refresh) {
    return 'invalid';
  }

  try {
    const response = await refreshClient.post<TokenPair>('/auth/refresh/', {
      refresh,
    });
    const nextTokens: TokenPair = {
      access: response.data.access,
      refresh: response.data.refresh ?? refresh,
    };
    await saveTokens(nextTokens);
    lastRefreshedAccessToken = nextTokens.access;
    return 'ok';
  } catch (err) {
    if (axios.isAxiosError(err)) {
      const status = err.response?.status;
      if (status === 400 || status === 401 || status === 403) {
        await clearTokens();
        lastRefreshedAccessToken = null;
        return 'invalid';
      }
    }
    // Network timeout, offline, or 5xx cold-start error: preserve tokens!
    return 'transient';
  }
}

apiClient.interceptors.request.use(async (config) => {
  if (API_CONFIG_ERROR) {
    return Promise.reject(new Error(API_CONFIG_ERROR));
  }

  const tracked = config as TrackedConfig;
  tracked._slowTimer = setTimeout(() => {
    tracked._markedSlow = true;
    useNetworkStore.getState().incrementSlow();
  }, SLOW_REQUEST_THRESHOLD_MS);

  const path = config.url ?? '';
  if (AUTH_SKIP_PATHS.some((skip) => path.includes(skip))) {
    return config;
  }

  const accessToken = await getAccessToken();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    clearSlowTimer(response.config as TrackedConfig);
    useNetworkStore.getState().setOffline(false);
    return response;
  },
  async (error: AxiosError) => {
    const original = error.config as TrackedConfig | undefined;
    clearSlowTimer(original);

    if (!error.response && !axios.isCancel(error)) {
      useNetworkStore.getState().setOffline(true);
    }

    if (!original || error.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    const path = original.url ?? '';
    if (AUTH_SKIP_PATHS.some((skip) => path.includes(skip))) {
      return Promise.reject(error);
    }

    original._retry = true;

    // Single-flight refresh avoids racing requests rotating/blacklisting each other.
    if (!refreshInFlight) {
      refreshInFlight = rotateAccessToken().finally(() => {
        refreshInFlight = null;
      });
    }

    const outcome = await refreshInFlight;
    if (outcome === 'invalid') {
      onSessionExpired?.();
      return Promise.reject(error);
    }
    if (outcome === 'transient' || !lastRefreshedAccessToken) {
      return Promise.reject(error);
    }

    original.headers.Authorization = `Bearer ${lastRefreshedAccessToken}`;
    return apiClient(original);
  },
);
