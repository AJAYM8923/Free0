import { Ionicons } from '@expo/vector-icons';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListingGridCard } from '../../../components/listings/ListingGridCard';
import { AppButton } from '../../../components/ui/AppButton';
import { AppInput } from '../../../components/ui/AppInput';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';
import { Free0Logo } from '../../../components/ui/Free0Logo';
import { colors, fonts, radius, spacing, typography } from '../../../constants/theme';
import { fetchMe } from '../../../services/auth';
import { getApiErrorMessage } from '../../../services/errors';
import { fetchCategories, fetchListings } from '../../../services/listings';
import { fetchUnreadNotificationCount } from '../../../services/notifications';
import { ListingType } from '../../../types/api';

const WELCOME_ART = require('../../../assets/welcome-art.png');

export default function HomeTabScreen() {
  const router = useRouter();
  const [selectedType, setSelectedType] = useState<ListingType | undefined>(undefined);
  const [cityOverride, setCityOverride] = useState<string | null>(null);
  const [areaModalOpen, setAreaModalOpen] = useState(false);
  const [areaDraft, setAreaDraft] = useState('');
  const [catModalOpen, setCatModalOpen] = useState(false);

  const { data: me } = useQuery({ queryKey: ['me'], queryFn: fetchMe });
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: fetchUnreadNotificationCount,
    refetchInterval: 30_000,
  });

  const displayArea =
    cityOverride !== null
      ? cityOverride || 'All areas'
      : [me?.locality, me?.city].filter(Boolean).join(', ') || 'Select area';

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
    queryKey: ['listings', 'home', selectedType ?? 'ALL', cityOverride ?? ''],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      fetchListings({
        page: pageParam,
        listing_type: selectedType,
        city: cityOverride?.trim() || undefined,
        ordering: '-created_at',
      }),
    getNextPageParam: (lastPage, allPages) =>
      lastPage.next ? allPages.length + 1 : undefined,
  });

  const listings = data?.pages.flatMap((page) => page.results) ?? [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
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
          <View style={styles.headerBlock}>
            <View style={styles.topRow}>
              <Free0Logo />
              <Pressable
                onPress={() => router.push('/(app)/notifications')}
                accessibilityRole="button"
                accessibilityLabel="Open notifications"
                style={styles.bellBtn}
              >
                <Ionicons name="notifications-outline" size={22} color={colors.textPrimary} />
                {unreadCount > 0 && <View style={styles.unreadDot} />}
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                setAreaDraft(cityOverride ?? me?.city ?? '');
                setAreaModalOpen(true);
              }}
              style={styles.locationRow}
              accessibilityRole="button"
              accessibilityLabel="Select area"
            >
              <Ionicons name="location-outline" size={18} color={colors.primary} />
              <Text style={styles.locationText} numberOfLines={1}>
                {displayArea}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.primary} />
            </Pressable>

            <View style={styles.searchRow}>
              <Pressable
                onPress={() => router.push('/(app)/(tabs)/explore')}
                style={styles.searchBox}
                accessibilityRole="button"
                accessibilityLabel="Search items"
              >
                <Ionicons name="search-outline" size={20} color={colors.textSecondary} />
                <Text style={styles.searchPlaceholder}>Search items near you</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/(app)/(tabs)/explore')}
                style={styles.filterBtn}
                accessibilityRole="button"
                accessibilityLabel="Open search filters"
              >
                <Ionicons name="options-outline" size={22} color={colors.primary} />
              </Pressable>
            </View>

            <View style={styles.chipsRow}>
              {(
                [
                  { value: undefined, label: 'All' },
                  { value: 'SWAP', label: 'Swaps' },
                  { value: 'GIVEAWAY', label: 'Giveaways' },
                ] as const
              ).map((opt) => {
                const active = selectedType === opt.value;
                return (
                  <Pressable
                    key={opt.label}
                    onPress={() => setSelectedType(opt.value)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}

              <Pressable
                onPress={() => setCatModalOpen(true)}
                style={styles.chip}
                accessibilityRole="button"
                accessibilityLabel="Browse categories"
              >
                <Ionicons name="grid-outline" size={15} color={colors.textPrimary} />
                <Text style={styles.chipText}>More</Text>
              </Pressable>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recently added</Text>
              <Pressable onPress={() => router.push('/(app)/(tabs)/explore')} hitSlop={8}>
                <Text style={styles.seeAll}>See all</Text>
              </Pressable>
            </View>

            {isError && (
              <View style={{ gap: spacing.sm }}>
                <ErrorBanner
                  message={getApiErrorMessage(error, 'Could not load listings.')}
                />
                <AppButton label="Try again" variant="secondary" onPress={() => void refetch()} />
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.gridItem}>
            <ListingGridCard
              listing={item}
              onPress={() => router.push(`/(app)/listing/${item.id}`)}
            />
          </View>
        )}
        ListFooterComponent={
          isFetchingNextPage ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : !isError ? (
            <View style={styles.emptyWrap}>
              <Image source={WELCOME_ART} style={styles.emptyArt} resizeMode="contain" />
              <Text style={styles.emptyTitle}>Be the first to share</Text>
              <Text style={styles.emptyBody}>
                {cityOverride
                  ? `No listings in ${cityOverride} yet. Give something you’re done with a new home.`
                  : 'No listings yet. Give something you’re done with a new home.'}
              </Text>
              <View style={{ width: 220, marginTop: spacing.xs }}>
                <AppButton
                  label="List an item"
                  leadingIcon="add"
                  onPress={() => router.push('/(app)/(tabs)/create')}
                />
              </View>
            </View>
          ) : undefined
        }
      />

      <Modal
        visible={areaModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setAreaModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Choose area</Text>
            <AppInput
              label="City or locality"
              leftIcon="location-outline"
              placeholder="e.g. Kochi, Kakkanad"
              value={areaDraft}
              onChangeText={setAreaDraft}
            />
            <AppButton
              label="Apply area"
              onPress={() => {
                setCityOverride(areaDraft.trim() || '');
                setAreaModalOpen(false);
              }}
            />
            <AppButton
              label="Show all areas"
              variant="ghost"
              onPress={() => {
                setCityOverride('');
                setAreaModalOpen(false);
              }}
            />
          </View>
        </View>
      </Modal>

      <Modal
        visible={catModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCatModalOpen(false)}
      >
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.modalTitle}>Categories</Text>
              <Pressable onPress={() => setCatModalOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>
            <View style={styles.catGrid}>
              {categories.map((cat) => (
                <Pressable
                  key={cat.id}
                  style={styles.catPill}
                  onPress={() => {
                    setCatModalOpen(false);
                    router.push({
                      pathname: '/(app)/(tabs)/explore',
                      params: { category: cat.id },
                    });
                  }}
                >
                  <Ionicons
                    name={(cat.icon || 'grid-outline') as keyof typeof Ionicons.glyphMap}
                    size={16}
                    color={colors.primary}
                  />
                  <Text style={styles.catPillText}>{cat.name}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.md,
    paddingBottom: 32,
    flexGrow: 1,
  },
  headerBlock: {
    gap: spacing.lg,
    marginBottom: spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bellBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 9,
    height: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.unreadDot,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: -spacing.xs,
    minHeight: 32,
  },
  locationText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.primary,
    maxWidth: 260,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  searchBox: {
    flex: 1,
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
  },
  searchPlaceholder: {
    ...typography.body,
    color: colors.textSecondary,
  },
  filterBtn: {
    width: 54,
    height: 54,
    borderRadius: radius.md,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  chipText: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  chipTextActive: {
    color: colors.white,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  sectionTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  seeAll: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.primary,
  },
  gridRow: {
    gap: spacing.gridGap,
    marginBottom: spacing.xl,
  },
  gridItem: {
    flex: 1,
    maxWidth: '50%',
  },
  loadingWrap: {
    paddingVertical: spacing.xxl * 2,
    alignItems: 'center',
  },
  footerLoader: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.md,
  },
  emptyArt: {
    width: 240,
    height: 210,
  },
  emptyTitle: {
    ...typography.title,
    fontSize: 24,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptyBody: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 300,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(21, 46, 39, 0.45)',
    justifyContent: 'center',
    padding: spacing.gutter,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
  },
  modalTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(21, 46, 39, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.gutter,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catPillText: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
});
