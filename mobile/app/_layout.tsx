import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { useFonts } from '@expo-google-fonts/dm-sans/useFonts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from 'axios';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { NetworkStatusBanner } from '../components/ui/NetworkStatusBanner';
import { colors, fonts, spacing } from '../constants/theme';
import { API_CONFIG_ERROR, setSessionExpiredHandler } from '../services/api';
import { fetchMe } from '../services/auth';
import { initSentry } from '../services/sentry';
import { clearTokens, getAccessToken, getRefreshToken } from '../services/tokenStorage';
import { useAuthStore } from '../store/authStore';

initSentry();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
    mutations: {
      retry: 0,
    },
  },
});

function AuthGate() {
  const router = useRouter();
  const segments = useSegments();
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const setHydrated = useAuthStore((state) => state.setHydrated);
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const resetAuth = useAuthStore((state) => state.resetAuth);
  const hydratedOnce = useRef(false);

  useEffect(() => {
    setSessionExpiredHandler(() => {
      queryClient.clear();
      resetAuth();
    });
  }, [resetAuth]);

  useEffect(() => {
    if (hydratedOnce.current) return;
    hydratedOnce.current = true;

    async function hydrateSession() {
      try {
        const [access, refresh] = await Promise.all([
          getAccessToken(),
          getRefreshToken(),
        ]);
        if (!access && !refresh) {
          setAuthenticated(false);
          return;
        }
        const me = await fetchMe();
        queryClient.setQueryData(['me'], me);
        setAuthenticated(true);
      } catch (err) {
        // Only clear session on actual auth rejection; keep tokens during offline/cold start.
        const status = axios.isAxiosError(err) ? err.response?.status : undefined;
        if (status === 401 || status === 403) {
          await clearTokens();
          queryClient.clear();
          setAuthenticated(false);
        } else {
          setAuthenticated(true);
        }
      } finally {
        setHydrated(true);
      }
    }

    void hydrateSession();
  }, [setAuthenticated, setHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/welcome');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(app)/(tabs)');
    }
  }, [isAuthenticated, isHydrated, router, segments]);

  if (!isHydrated) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(app)" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  });

  if (API_CONFIG_ERROR) {
    return (
      <SafeAreaProvider>
        <View style={styles.configError}>
          <Text style={styles.configTitle}>Configuration Error</Text>
          <Text style={styles.configText}>{API_CONFIG_ERROR}</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  if (!fontsLoaded) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <NetworkStatusBanner />
        <AuthGate />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  configError: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
  configTitle: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.error,
  },
  configText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
    textAlign: 'center',
  },
});
