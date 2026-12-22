import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

import { TokenPair } from '../types/api';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from './tokenStorage';

const DEFAULT_DEV_API_URL = 'http://localhost:8000/api/v1';

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL?.trim() || DEFAULT_DEV_API_URL
).replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const AUTH_SKIP_PATHS = [
  '/auth/login/',
  '/auth/register/',
  '/auth/refresh/',
  '/auth/password-reset/',
  '/auth/password-reset-confirm/',
  '/health/',
];

let onSessionExpired: (() => void) | null = null;
let refreshInFlight: Promise<string | null> | null = null;

export function setSessionExpiredHandler(handler: () => void): void {
  onSessionExpired = handler;
}

async function rotateAccessToken(): Promise<string | null> {
  const refresh = await getRefreshToken();
  if (!refresh) {
    return null;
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
    return nextTokens.access;
  } catch {
    await clearTokens();
    return null;
  }
}

apiClient.interceptors.request.use(async (config) => {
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
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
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

    const nextAccessToken = await refreshInFlight;
    if (!nextAccessToken) {
      onSessionExpired?.();
      return Promise.reject(error);
    }

    original.headers.Authorization = `Bearer ${nextAccessToken}`;
    return apiClient(original);
  },
);
