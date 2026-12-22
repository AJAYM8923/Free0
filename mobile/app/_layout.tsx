import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
  useFonts,
} from '@expo-google-fonts/dm-sans';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors } from '../constants/theme';
import { setSessionExpiredHandler } from '../services/api';
import { fetchMe } from '../services/auth';
import { clearTokens, getAccessToken, getRefreshToken } from '../services/tokenStorage';
import { useAuthStore } from '../store/authStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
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
      } catch {
        await clearTokens();
        queryClient.clear();
        setAuthenticated(false);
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
});
