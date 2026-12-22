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

import { AppButton } from '../../../components/ui/AppButton';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';
import { colors, radius, spacing, typography } from '../../../constants/theme';
import { fetchMe } from '../../../services/auth';
import { getApiErrorMessage } from '../../../services/errors';

export default function ProfileTabScreen() {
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
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
        <Pressable
          onPress={() => router.push('/(app)/settings')}
          accessibilityRole="button"
          accessibilityLabel="Open settings"
          style={styles.iconButton}
        >
          <Ionicons name="settings-outline" size={20} color={colors.secondary} />
        </Pressable>
      </View>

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
                    { color: me.email_verified ? colors.success : colors.textSecondary },
                  ]}
                >
                  {me.email_verified ? 'Yes' : 'No'}
                </Text>
                <Text style={styles.statLabel}>Verified</Text>
              </View>
            </View>

            <AppButton
              label="Edit Profile"
              variant="secondary"
              onPress={() => router.push('/(app)/edit-profile')}
            />
            <AppButton
              label="My Listings"
              variant="secondary"
              onPress={() => router.push('/(app)/my-listings')}
            />
            <AppButton
              label="Exchange Requests"
              onPress={() => router.push('/(app)/exchange')}
            />
            <AppButton
              label="Wish Lists"
              variant="secondary"
              onPress={() => router.push('/(app)/wishlists')}
            />
            <AppButton
              label="My Reviews"
              variant="ghost"
              onPress={() => router.push(`/(app)/reviews/${me.id}`)}
            />
            <AppButton
              label="Notifications"
              variant="ghost"
              onPress={() => router.push('/(app)/notifications')}
            />
          </View>
        )}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerTitle: {
    ...typography.title,
    fontSize: 20,
    color: colors.secondary,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    padding: spacing.xl,
    gap: spacing.xl,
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
});
