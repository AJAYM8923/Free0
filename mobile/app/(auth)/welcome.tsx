import axios from 'axios';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../../components/ui/AppButton';
import { colors, radius, spacing, typography } from '../../constants/theme';
import { API_BASE_URL } from '../../services/api';
import { fetchHealthStatus, HealthCheckResult } from '../../services/health';

type ConnectionState =
  | { kind: 'checking' }
  | { kind: 'done'; result: HealthCheckResult };

const HIGHLIGHTS = ['Swap', 'Give Away', 'Local Reuse'] as const;

export default function WelcomeScreen() {
  const router = useRouter();
  const [connection, setConnection] = useState<ConnectionState>({
    kind: 'checking',
  });
  const abortRef = useRef<AbortController | null>(null);

  const checkBackend = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setConnection({ kind: 'checking' });

    try {
      const result = await fetchHealthStatus(controller.signal);
      if (!controller.signal.aborted) {
        setConnection({ kind: 'done', result });
      }
    } catch (error) {
      if (!axios.isCancel(error) && !controller.signal.aborted) {
        setConnection({
          kind: 'done',
          result: {
            reachable: false,
            healthy: false,
            errorMessage: 'Unexpected connection error',
          },
        });
      }
    }
  }, []);

  useEffect(() => {
    if (!__DEV__) return;
    void checkBackend();
    return () => {
      abortRef.current?.abort();
    };
  }, [checkBackend]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <View style={styles.brandMark} accessibilityLabel="Free0 logo">
            <Text style={styles.brandMarkText}>F0</Text>
          </View>

          <Text style={styles.title}>Free0</Text>
          <Text style={styles.tagline}>Give. Get. Reuse.</Text>

          <Text style={styles.description}>
            Swap items you no longer use or give them away to neighbors nearby.
            No money involved — just practical community reuse.
          </Text>

          <View style={styles.pillRow}>
            {HIGHLIGHTS.map((label) => (
              <View key={label} style={styles.pill}>
                <Text style={styles.pillText}>{label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.actions}>
            <AppButton
              label="Create Account"
              onPress={() => router.push('/(auth)/register')}
            />
            <AppButton
              label="Log In"
              variant="secondary"
              onPress={() => router.push('/(auth)/login')}
            />
          </View>

          {__DEV__ && (
            <DevConnectionCard
              connection={connection}
              onRetry={() => void checkBackend()}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

interface DevConnectionCardProps {
  connection: ConnectionState;
  onRetry: () => void;
}

function DevConnectionCard({ connection, onRetry }: DevConnectionCardProps) {
  let dotColor: string = colors.warning;
  let statusTitle = 'Checking backend connection...';
  let statusDetail = API_BASE_URL;

  if (connection.kind === 'done') {
    const { result } = connection;
    if (result.healthy && result.data) {
      dotColor = colors.success;
      statusTitle = `Backend connected · DB ${result.data.database}`;
      statusDetail = `${result.data.service} (${result.data.version}) · ${API_BASE_URL}`;
    } else if (result.reachable) {
      dotColor = colors.warning;
      statusTitle = `Backend degraded · ${result.errorMessage ?? 'Check DB'}`;
      statusDetail = API_BASE_URL;
    } else {
      dotColor = colors.error;
      statusTitle = 'Backend unreachable';
      statusDetail = `${result.errorMessage ?? 'Network error'} · ${API_BASE_URL}`;
    }
  }

  return (
    <View style={styles.devCard} accessibilityLiveRegion="polite">
      <View style={styles.devHeader}>
        <Text style={styles.devBadge}>DEV ONLY</Text>
        <Text style={styles.devTitle}>API Health</Text>
      </View>

      <View style={styles.statusRow}>
        {connection.kind === 'checking' ? (
          <ActivityIndicator size="small" color={colors.warning} />
        ) : (
          <View style={[styles.statusDot, { backgroundColor: dotColor }]} />
        )}
        <View style={styles.statusCopy}>
          <Text style={styles.statusTitle}>{statusTitle}</Text>
          <Text style={styles.statusDetail} numberOfLines={2}>
            {statusDetail}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={onRetry}
        style={({ pressed }) => [
          styles.retryButton,
          pressed && styles.retryButtonPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Retry backend health check"
      >
        <Text style={styles.retryButtonText}>Check Again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl * 1.5,
    paddingBottom: spacing.xl,
  },
  hero: {
    alignItems: 'center',
  },
  brandMark: {
    width: 72,
    height: 72,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  brandMarkText: {
    color: colors.white,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  title: {
    ...typography.display,
    color: colors.secondary,
  },
  tagline: {
    ...typography.subtitle,
    color: colors.primary,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  description: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  pill: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  pillText: {
    ...typography.label,
    color: colors.secondary,
  },
  footer: {
    gap: spacing.xl,
    marginTop: spacing.xxl,
  },
  actions: {
    gap: spacing.md,
  },
  devCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  devHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  devBadge: {
    ...typography.label,
    fontSize: 10,
    color: colors.secondary,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  devTitle: {
    ...typography.label,
    color: colors.textSecondary,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: radius.pill,
  },
  statusCopy: {
    flex: 1,
    gap: 2,
  },
  statusTitle: {
    ...typography.body,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  statusDetail: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textSecondary,
  },
  retryButton: {
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryButtonPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  retryButtonText: {
    ...typography.subtitle,
    fontSize: 14,
    color: colors.secondary,
  },
});
