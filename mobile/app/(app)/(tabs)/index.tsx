import { Ionicons } from '@expo/vector-icons';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListingCard } from '../../../components/listings/ListingCard';
import { AppButton } from '../../../components/ui/AppButton';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';
import { colors, radius, spacing, typography } from '../../../constants/theme';
import { fetchMe } from '../../../services/auth';
import { getApiErrorMessage } from '../../../services/errors';
import { fetchCategories, fetchListings } from '../../../services/listings';
import { fetchUnreadNotificationCount } from '../../../services/notifications';
import { ListingType } from '../../../types/api';

function extractNextPage(nextUrl: string | null, currentPage: number): number | undefined {
  return nextUrl ? currentPage + 1 : undefined;
}

export default function HomeTabScreen() {
  const router = useRouter();
  const [selectedType, setSelectedType] = useState<ListingType | undefined>(undefined);

  const { data: me } = useQuery({
    queryKey: ['me'],
    queryFn: fetchMe,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: fetchUnreadNotificationCount,
    refetchInterval: 30_000,
  });

  const {
    data,
    isLoading,
    isError,
    error,
    isRefetching,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: ['listings', 'home', selectedType ?? 'ALL'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      fetchListings({
        page: pageParam,
        listing_type: selectedType,
        ordering: '-created_at',
      }),
    getNextPageParam: (lastPage, allPages) =>
      extractNextPage(lastPage.next, allPages.length),
  });

  const listings = data?.pages.flatMap((page) => page.results) ?? [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>Free0</Text>
          <Text style={styles.tagline}>Give. Get. Reuse.</Text>
        </View>
        <View style={styles.headerRight}>
          {me?.city ? (
            <View style={styles.cityPill}>
              <Ionicons name="location-outline" size={13} color={colors.primaryDark} />
              <Text style={styles.cityPillText} numberOfLines={1}>
                {me.locality || me.city}
              </Text>
            </View>
          ) : null}
          <Pressable
            onPress={() => router.push('/(app)/notifications')}
            accessibilityRole="button"
            accessibilityLabel="Open notifications"
            style={styles.bellButton}
          >
            <Ionicons name="notifications-outline" size={20} color={colors.secondary} />
            {unreadCount > 0 && (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              void fetchNextPage();
            }
          }}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              {isError && (
                <ErrorBanner
                  message={getApiErrorMessage(error, 'Could not load listings.')}
                />
              )}

              <Pressable
                onPress={() => router.push('/(app)/(tabs)/explore')}
                accessibilityRole="button"
                accessibilityLabel="Search and explore listings"
                style={styles.searchPrompt}
              >
                <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
                <Text style={styles.searchPromptText}>Search items, books, tools...</Text>
              </Pressable>

              {categories.length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.categoryRail}
                >
                  {categories.map((cat) => (
                    <Pressable
                      key={cat.id}
                      onPress={() =>
                        router.push({
                          pathname: '/(app)/(tabs)/explore',
                          params: { category: cat.id },
                        })
                      }
                      style={styles.catChip}
                    >
                      <Ionicons
                        name={(cat.icon || 'grid-outline') as keyof typeof Ionicons.glyphMap}
                        size={14}
                        color={colors.primaryDark}
                      />
                      <Text style={styles.catChipText}>{cat.name}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}

              <View style={styles.filterRow}>
                {([
                  { value: undefined, label: 'All' },
                  { value: 'SWAP', label: 'Swaps' },
                  { value: 'GIVEAWAY', label: 'Giveaways' },
                ] as const).map((opt) => {
                  const active = selectedType === opt.value;
                  return (
                    <Pressable
                      key={opt.label}
                      onPress={() => setSelectedType(opt.value)}
                      style={[styles.typeChip, active && styles.typeChipActive]}
                    >
                      <Text
                        style={[
                          styles.typeChipText,
                          active && styles.typeChipTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.sectionTitle}>Recently added</Text>
            </View>
          }
          renderItem={({ item }) => (
            <ListingCard
              listing={item}
              onPress={() => router.push(`/(app)/listing/${item.id}`)}
            />
          )}
          ListFooterComponent={
            isFetchingNextPage ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            !isError ? (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="leaf-outline" size={28} color={colors.primaryDark} />
                </View>
                <Text style={styles.emptyTitle}>No items here yet</Text>
                <Text style={styles.emptyBody}>
                  Be the first in your neighborhood to swap an unused item or give
                  something away for free.
                </Text>
                <AppButton
                  label="List an Item"
                  onPress={() => router.push('/(app)/(tabs)/create')}
                />
              </View>
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.md,
  },
  brand: {
    ...typography.title,
    color: colors.secondary,
  },
  tagline: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  bellButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    borderRadius: radius.pill,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    color: colors.white,
    fontSize: 9,
    fontWeight: '700',
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    maxWidth: 160,
  },
  cityPillText: {
    ...typography.label,
    color: colors.primaryDark,
    fontSize: 12,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: spacing.lg,
    flexGrow: 1,
  },
  listHeader: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  searchPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 46,
  },
  searchPromptText: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 14,
  },
  categoryRail: {
    gap: spacing.sm,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  catChipText: {
    ...typography.caption,
    color: colors.secondary,
    fontWeight: '500',
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  typeChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeChipActive: {
    backgroundColor: colors.secondary,
    borderColor: colors.secondary,
  },
  typeChipText: {
    ...typography.label,
    fontSize: 12,
    color: colors.secondary,
  },
  typeChipTextActive: {
    color: colors.white,
  },
  sectionTitle: {
    ...typography.subtitle,
    color: colors.secondary,
  },
  footerLoader: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  emptyCard: {
    marginTop: spacing.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    ...typography.subtitle,
    fontSize: 17,
    color: colors.secondary,
  },
  emptyBody: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
});
