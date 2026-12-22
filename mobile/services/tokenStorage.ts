import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { TokenPair } from '../types/api';

const ACCESS_TOKEN_KEY = 'free0.access_token';
const REFRESH_TOKEN_KEY = 'free0.refresh_token';

// SecureStore is native-only (Android Keystore / iOS Keychain).
// On web preview, keep tokens in memory only — never plain AsyncStorage/localStorage.
const webMemoryTokens: { access: string | null; refresh: string | null } = {
  access: null,
  refresh: null,
};

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (key === ACCESS_TOKEN_KEY) webMemoryTokens.access = value;
    if (key === REFRESH_TOKEN_KEY) webMemoryTokens.refresh = value;
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (key === ACCESS_TOKEN_KEY) return webMemoryTokens.access;
    if (key === REFRESH_TOKEN_KEY) return webMemoryTokens.refresh;
    return null;
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (key === ACCESS_TOKEN_KEY) webMemoryTokens.access = null;
    if (key === REFRESH_TOKEN_KEY) webMemoryTokens.refresh = null;
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function saveTokens(tokens: TokenPair): Promise<void> {
  await Promise.all([
    setItem(ACCESS_TOKEN_KEY, tokens.access),
    setItem(REFRESH_TOKEN_KEY, tokens.refresh),
  ]);
}

export async function getAccessToken(): Promise<string | null> {
  return getItem(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return getItem(REFRESH_TOKEN_KEY);
}

export async function clearTokens(): Promise<void> {
  await Promise.all([
    deleteItem(ACCESS_TOKEN_KEY),
    deleteItem(REFRESH_TOKEN_KEY),
  ]);
}
