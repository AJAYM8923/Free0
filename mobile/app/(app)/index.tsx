import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../../components/ui/AppButton';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { colors, radius, spacing, typography } from '../../constants/theme';
import { fetchMe } from '../../services/auth';
import { getApiErrorMessage } from '../../services/errors';

export default function HomeScreen() {
  const router = useRouter();
  const {
    data: me,
    isLoading,
    isError,
    error,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['me'],
    queryFn: fetchMe,
  });

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  const initials = (me?.display_name || me?.email || 'F')
    .trim()
    .slice(0, 2)
    .toUpperCase();

  const locationLabel = [me?.locality, me?.city].filter(Boolean).join(', ');

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Free0</Text>
            <Text style={styles.tagline}>Give. Get. Reuse.</Text>
          </View>
          <Pressable
            onPress={() => router.push('/(app)/settings')}
            accessibilityRole="button"
            accessibilityLabel="Open settings"
            style={styles.iconButton}
          >
            <Ionicons name="settings-outline" size={22} color={colors.secondary} />
          </Pressable>
        </View>

        {isError && (
          <ErrorBanner message={getApiErrorMessage(error, 'Could not load your profile.')} />
        )}

        {me && (
          <View style={styles.profileCard}>
            <View style={styles.profileTop}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
              <View style={styles.profileMeta}>
                <Text style={styles.name}>{me.display_name || 'Free0 Member'}</Text>
                <Text style={styles.email}>{me.email}</Text>
                {locationLabel ? (
                  <View style={styles.locationRow}>
                    <Ionicons
                      name="location-outline"
                      size={14}
                      color={colors.textSecondary}
                    />
                    <Text style={styles.locationText}>{locationLabel}</Text>
                  </View>
                ) : (
                  <Text style={styles.locationHint}>Add your city or locality</Text>
                )}
              </View>
            </View>

            {me.bio ? <Text style={styles.bio}>{me.bio}</Text> : null}

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{me.completed_exchanges_count}</Text>
                <Text style={styles.statLabel}>Exchanges</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={styles.statValue}>
                  {me.average_rating !== null ? me.average_rating.toFixed(1) : '—'}
                </Text>
                <Text style={styles.statLabel}>Rating</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text
                  style={[
                    styles.statValue,
                    { color: me.email_verified ? colors.success : colors.warning },
                  ]}
                >
                  {me.email_verified ? 'Yes' : 'Soon'}
                </Text>
                <Text style={styles.statLabel}>Verified</Text>
              </View>
            </View>

            <AppButton
              label="Edit Profile"
              variant="secondary"
              onPress={() => router.push('/(app)/edit-profile')}
            />
          </View>
        )}

        <View style={styles.nextCard}>
          <View style={styles.nextIconWrap}>
            <Ionicons name="leaf-outline" size={20} color={colors.primaryDark} />
          </View>
          <View style={styles.nextCopy}>
            <Text style={styles.nextTitle}>You are signed in</Text>
            <Text style={styles.nextBody}>
              Phase 2 authentication and profiles are live. Item listings, categories,
              and photo uploads arrive in Phase 3.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  container: {
    padding: spacing.xl,
    gap: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greeting: {
    ...typography.title,
    color: colors.secondary,
  },
  tagline: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.title,
    color: colors.primaryDark,
  },
  profileMeta: {
    flex: 1,
    gap: 2,
  },
  name: {
    ...typography.subtitle,
    fontSize: 18,
    color: colors.textPrimary,
  },
  email: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  locationText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  locationHint: {
    ...typography.caption,
    color: colors.primaryDark,
    marginTop: 2,
  },
  bio: {
    ...typography.body,
    color: colors.textPrimary,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
  },
  statValue: {
    ...typography.subtitle,
    color: colors.secondary,
  },
  statLabel: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textSecondary,
  },
  nextCard: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  nextIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextCopy: {
    flex: 1,
    gap: 4,
  },
  nextTitle: {
    ...typography.subtitle,
    fontSize: 15,
    color: colors.secondary,
  },
  nextBody: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
