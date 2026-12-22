import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, radius, spacing } from '../../constants/theme';
import { apiClient } from '../../services/api';
import { useNetworkStore } from '../../store/networkStore';

export function NetworkStatusBanner() {
  const insets = useSafeAreaInsets();
  const isOffline = useNetworkStore((state) => state.isOffline);
  const slowRequestCount = useNetworkStore((state) => state.slowRequestCount);
  const setOffline = useNetworkStore((state) => state.setOffline);
  const [checking, setChecking] = useState(false);

  const showSlow = slowRequestCount > 0 && !isOffline;
  if (!isOffline && !showSlow) {
    return null;
  }

  async function retryConnection() {
    if (checking) return;
    setChecking(true);
    try {
      await apiClient.get('/health/');
      setOffline(false);
    } catch {
      setOffline(true);
    } finally {
      setChecking(false);
    }
  }

  return (
    <View
      style={[
        styles.wrapper,
        { paddingTop: Math.max(insets.top, spacing.xs) },
      ]}
      pointerEvents="box-none"
    >
      <View style={[styles.banner, isOffline ? styles.offline : styles.slow]}>
        <Text style={styles.text}>
          {isOffline
            ? 'Connection unavailable. Check your internet and retry.'
            : 'Waking up the server… this can take a few seconds.'}
        </Text>
        {isOffline && (
          <Pressable
            onPress={() => void retryConnection()}
            disabled={checking}
            style={styles.retryBtn}
          >
            <Text style={styles.retryText}>{checking ? '…' : 'Retry'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    paddingHorizontal: spacing.md,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
  },
  offline: {
    backgroundColor: colors.errorSoft,
    borderColor: '#F3C8C3',
  },
  slow: {
    backgroundColor: colors.warningSoft,
    borderColor: '#EFE0AD',
  },
  text: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textPrimary,
  },
  retryBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  retryText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.primary,
  },
});
