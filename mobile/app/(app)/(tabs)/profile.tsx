import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Image,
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
import { colors, fonts, radius, spacing, typography } from '../../../constants/theme';
import { fetchMe } from '../../../services/auth';
import { getApiErrorMessage } from '../../../services/errors';
import { fetchExchanges } from '../../../services/exchanges';
import { fetchUnreadNotificationCount } from '../../../services/notifications';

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

  const { data: pendingExchanges } = useQuery({
    queryKey: ['exchanges', 'received', 'PENDING'],
    queryFn: () => fetchExchanges('received', 'PENDING'),
  });

  const { data: unreadNotifications = 0 } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: fetchUnreadNotificationCount,
    refetchInterval: 30_000,
  });

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  const initials = (me?.display_name || me?.email || 'F')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const locationLabel = [me?.locality, me?.city].filter(Boolean).join(', ');
  const exchangeBadge = pendingExchanges?.count ?? 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.pageTitle}>Profile</Text>
          <Pressable
            onPress={() => router.push('/(app)/settings')}
            accessibilityRole="button"
            accessibilityLabel="Open settings"
            style={styles.gearBtn}
          >
            <Ionicons name="settings-outline" size={22} color={colors.textPrimary} />
          </Pressable>
        </View>

        {isError && (
          <ErrorBanner message={getApiErrorMessage(error, 'Could not load your profile.')} />
        )}

        {me && (
          <>
            <View style={styles.identityRow}>
              {me.avatar_url ? (
                <Image source={{ uri: me.avatar_url }} style={styles.avatarImg} />
              ) : (
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarText}>{initials}</Text>
                </View>
              )}

              <View style={styles.identityCopy}>
                <Text style={styles.name} numberOfLines={1}>
                  {me.display_name || 'Free0 Member'}
                </Text>
                <Text style={styles.email} numberOfLines={1}>
                  {me.email}
                </Text>
                <Pressable
                  onPress={() => router.push('/(app)/edit-profile')}
                  style={styles.locationRow}
                >
                  <Ionicons name="location-outline" size={16} color={colors.primary} />
                  <Text style={styles.locationText} numberOfLines={1}>
                    {locationLabel || 'Add your area'}
                  </Text>
                  <Ionicons name="chevron-down" size={14} color={colors.primary} />
                </Pressable>
              </View>
            </View>

            <View style={styles.statsCard}>
              <View style={styles.statCol}>
                <Text style={styles.statValue}>{me.completed_exchanges_count}</Text>
                <Text style={styles.statLabel}>Exchanges</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statCol}>
                <Text style={styles.statValue}>
                  {me.average_rating !== null ? me.average_rating.toFixed(1) : '—'}
                </Text>
                <Text style={styles.statLabel}>Rating</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statCol}>
                <Text style={styles.statVerifyValue}>
                  {me.email_verified ? 'Verified' : 'Unverified'}
                </Text>
                <Text style={styles.statLabel}>Email</Text>
              </View>
            </View>

            <AppButton
              label="Edit profile"
              variant="secondary"
              onPress={() => router.push('/(app)/edit-profile')}
            />

            <View style={styles.sectionBlock}>
              <Text style={styles.sectionLabel}>MY ACTIVITY</Text>
              <View style={styles.groupCard}>
                <ActivityRow
                  icon="cube-outline"
                  label="My listings"
                  onPress={() => router.push('/(app)/my-listings')}
                />
                <ActivityRow
                  icon="swap-horizontal-outline"
                  label="Exchange requests"
                  badge={exchangeBadge}
                  onPress={() => router.push('/(app)/exchange')}
                />
                <ActivityRow
                  icon="heart-outline"
                  label="Wish lists"
                  onPress={() => router.push('/(app)/wishlists')}
                />
                <ActivityRow
                  icon="star-outline"
                  label="My reviews"
                  onPress={() => router.push(`/(app)/reviews/${me.id}`)}
                />
                <ActivityRow
                  icon="notifications-outline"
                  label="Notifications"
                  badge={unreadNotifications}
                  isLast
                  onPress={() => router.push('/(app)/notifications')}
                />
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

interface ActivityRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  badge?: number;
  isLast?: boolean;
  onPress: () => void;
}

function ActivityRow({ icon, label, badge = 0, isLast = false, onPress }: ActivityRowProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuRow,
        !isLast && styles.menuRowBorder,
        pressed && styles.menuRowPressed,
      ]}
    >
      <Ionicons name={icon} size={22} color={colors.primary} />
      <Text style={styles.menuLabel}>{label}</Text>
      {badge > 0 && (
        <View style={styles.menuBadge}>
          <Text style={styles.menuBadgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </Pressable>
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
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.md,
    paddingBottom: 32,
    gap: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageTitle: {
    ...typography.display,
    color: colors.textPrimary,
  },
  gearBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  avatarImg: {
    width: 78,
    height: 78,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  avatarCircle: {
    width: 78,
    height: 78,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fonts.bold,
    fontSize: 26,
    color: colors.primary,
  },
  identityCopy: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 26,
    color: colors.textPrimary,
  },
  email: {
    ...typography.caption,
    fontSize: 15,
    color: colors.textSecondary,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  locationText: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.primary,
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.mint,
    borderRadius: radius.xl,
    paddingVertical: spacing.xl - 4,
    paddingHorizontal: spacing.sm,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statDivider: {
    width: 1,
    height: 36,
    backgroundColor: 'rgba(0, 101, 72, 0.16)',
  },
  statValue: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.textPrimary,
  },
  statVerifyValue: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.textPrimary,
    marginVertical: 3,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  sectionBlock: {
    gap: spacing.md,
  },
  sectionLabel: {
    ...typography.sectionLabel,
    color: colors.textSecondary,
  },
  groupCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    minHeight: 62,
  },
  menuRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuRowPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  menuLabel: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  menuBadge: {
    minWidth: 26,
    height: 26,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 7,
  },
  menuBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.white,
  },
});
