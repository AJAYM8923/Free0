import { Ionicons } from '@expo/vector-icons';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListingCard } from '../../../components/listings/ListingCard';
import { AppButton } from '../../../components/ui/AppButton';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';
import { colors, radius, spacing, typography } from '../../../constants/theme';
import { CONDITION_OPTIONS, LISTING_TYPE_OPTIONS } from '../../../features/listings/schemas';
import { getApiErrorMessage } from '../../../services/errors';
import {
  fetchCategories,
  fetchListings,
  fetchNearbyListings,
} from '../../../services/listings';
import { CoarseCoordinates, getApproximateLocation } from '../../../services/location';
import { ItemCondition, ListingType } from '../../../types/api';

const RADIUS_OPTIONS = [5, 10, 25, 50, 100] as const;

type SortOption = '-created_at' | 'created_at' | 'title';

export default function ExploreTabScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState<string | undefined>(params.category);
  const [listingType, setListingType] = useState<ListingType | undefined>(undefined);
  const [condition, setCondition] = useState<ItemCondition | undefined>(undefined);
  const [city, setCity] = useState('');
  const [ordering, setOrdering] = useState<SortOption>('-created_at');

  const [nearbyCoords, setNearbyCoords] = useState<CoarseCoordinates | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(25);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => {
    if (params.category) {
      setCategory(params.category);
    }
  }, [params.category]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const activeFilterCount = [
    category,
    listingType,
    condition,
    city.trim() || undefined,
    nearbyCoords ? 'nearby' : undefined,
    ordering !== '-created_at' ? ordering : undefined,
  ].filter(Boolean).length;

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
    queryKey: [
      'listings',
      'explore',
      debouncedSearch,
      category ?? '',
      listingType ?? '',
      condition ?? '',
      city.trim(),
      ordering,
      nearbyCoords?.latitude ?? '',
      nearbyCoords?.longitude ?? '',
      radiusKm,
    ],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      const common = {
        page: pageParam,
        search: debouncedSearch || undefined,
        category,
        listing_type: listingType,
        condition,
        city: city.trim() || undefined,
      };
      if (nearbyCoords) {
        return fetchNearbyListings({
          ...common,
          lat: nearbyCoords.latitude,
          lon: nearbyCoords.longitude,
          radius_km: radiusKm,
        });
      }
      return fetchListings({
        ...common,
        ordering,
      });
    },
    getNextPageParam: (lastPage, allPages) =>
      lastPage.next ? allPages.length + 1 : undefined,
  });

  const listings = data?.pages.flatMap((page) => page.results) ?? [];
  const totalCount = data?.pages[0]?.count ?? 0;

  const toggleNearby = async () => {
    if (nearbyCoords) {
      setNearbyCoords(null);
      setLocationError(null);
      return;
    }

    setLocating(true);
    setLocationError(null);
    try {
      const coords = await getApproximateLocation();
      setNearbyCoords(coords);
    } catch (err) {
      setLocationError(
        err instanceof Error ? err.message : 'Unable to determine your location.',
      );
    } finally {
      setLocating(false);
    }
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategory(undefined);
    setListingType(undefined);
    setCondition(undefined);
    setCity('');
    setOrdering('-created_at');
    setNearbyCoords(null);
    setLocationError(null);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.headerTitle}>Explore</Text>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
            <TextInput
              placeholder="Search title, description, locality"
              placeholderTextColor={colors.textSecondary}
              value={searchInput}
              onChangeText={setSearchInput}
              returnKeyType="search"
              style={styles.searchInput}
            />
            {searchInput.length > 0 && (
              <Pressable onPress={() => setSearchInput('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
              </Pressable>
            )}
          </View>

          <Pressable
            onPress={() => setFilterOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Open filters"
            style={[
              styles.filterButton,
              activeFilterCount > 0 && styles.filterButtonActive,
            ]}
          >
            <Ionicons
              name="options-outline"
              size={20}
              color={activeFilterCount > 0 ? colors.white : colors.secondary}
            />
            {activeFilterCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            )}
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickRow}
        >
          <Pressable
            onPress={() => void toggleNearby()}
            style={[styles.pill, nearbyCoords && styles.pillActive]}
          >
            {locating ? (
              <ActivityIndicator size="small" color={colors.primaryDark} />
            ) : (
              <Ionicons
                name="navigate-outline"
                size={14}
                color={nearbyCoords ? colors.white : colors.primaryDark}
              />
            )}
            <Text style={[styles.pillText, nearbyCoords && styles.pillTextActive]}>
              {nearbyCoords ? `Within ${radiusKm} km` : 'Nearby'}
            </Text>
          </Pressable>

          {LISTING_TYPE_OPTIONS.map((opt) => {
            const active = listingType === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => setListingType(active ? undefined : opt.value)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}

          {activeFilterCount > 0 && (
            <Pressable onPress={clearAllFilters} style={styles.clearPill}>
              <Text style={styles.clearPillText}>Clear all</Text>
            </Pressable>
          )}
        </ScrollView>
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
              {locationError && <ErrorBanner tone="warning" message={locationError} />}
              {isError && (
                <ErrorBanner
                  message={getApiErrorMessage(error, 'Could not load results.')}
                />
              )}
              <Text style={styles.resultCount}>
                {totalCount} {totalCount === 1 ? 'item' : 'items'} found
              </Text>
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
                <Ionicons name="search-outline" size={32} color={colors.textSecondary} />
                <Text style={styles.emptyTitle}>No matching items</Text>
                <Text style={styles.emptyBody}>
                  Try broadening your search keywords, distance radius, or filters.
                </Text>
                {activeFilterCount > 0 || searchInput ? (
                  <AppButton
                    label="Clear Filters"
                    variant="secondary"
                    onPress={clearAllFilters}
                  />
                ) : null}
              </View>
            ) : undefined
          }
        />
      )}

      <Modal
        visible={filterOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setFilterOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Filters</Text>
              <Pressable onPress={() => setFilterOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={24} color={colors.secondary} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.sheetContent}>
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Category</Text>
                <View style={styles.chipWrap}>
                  <Pressable
                    onPress={() => setCategory(undefined)}
                    style={[styles.chip, !category && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, !category && styles.chipTextActive]}>
                      All
                    </Text>
                  </Pressable>
                  {categories.map((cat) => {
                    const active = category === cat.id;
                    return (
                      <Pressable
                        key={cat.id}
                        onPress={() => setCategory(active ? undefined : cat.id)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {cat.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Condition</Text>
                <View style={styles.chipWrap}>
                  {CONDITION_OPTIONS.map((opt) => {
                    const active = condition === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => setCondition(active ? undefined : opt.value)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>City</Text>
                <TextInput
                  placeholder="e.g. Kochi, Kozhikode"
                  placeholderTextColor={colors.textSecondary}
                  value={city}
                  onChangeText={setCity}
                  style={styles.cityInput}
                />
              </View>

              {nearbyCoords && (
                <View style={styles.filterSection}>
                  <Text style={styles.filterLabel}>Nearby distance</Text>
                  <View style={styles.chipWrap}>
                    {RADIUS_OPTIONS.map((km) => {
                      const active = radiusKm === km;
                      return (
                        <Pressable
                          key={km}
                          onPress={() => setRadiusKm(km)}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {km} km
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}

              {!nearbyCoords && (
                <View style={styles.filterSection}>
                  <Text style={styles.filterLabel}>Sort by</Text>
                  <View style={styles.chipWrap}>
                    {([
                      { value: '-created_at', label: 'Newest first' },
                      { value: 'created_at', label: 'Oldest first' },
                      { value: 'title', label: 'Title (A–Z)' },
                    ] as const).map((opt) => {
                      const active = ordering === opt.value;
                      return (
                        <Pressable
                          key={opt.value}
                          onPress={() => setOrdering(opt.value)}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}
            </ScrollView>

            <View style={styles.sheetFooter}>
              <AppButton
                label="Reset"
                variant="secondary"
                onPress={clearAllFilters}
              />
              <AppButton
                label="Show Results"
                onPress={() => setFilterOpen(false)}
              />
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
  topBar: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  headerTitle: {
    ...typography.title,
    fontSize: 20,
    color: colors.secondary,
  },
  searchRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    fontSize: 14,
    color: colors.textPrimary,
    paddingVertical: spacing.xs,
  },
  filterButton: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterButtonActive: {
    backgroundColor: colors.secondary,
    borderColor: colors.secondary,
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  quickRow: {
    gap: spacing.sm,
    paddingBottom: 2,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  pillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pillText: {
    ...typography.label,
    fontSize: 12,
    color: colors.secondary,
  },
  pillTextActive: {
    color: colors.white,
  },
  clearPill: {
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  clearPillText: {
    ...typography.label,
    fontSize: 12,
    color: colors.error,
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
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  resultCount: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '500',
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
  emptyTitle: {
    ...typography.subtitle,
    fontSize: 17,
    color: colors.secondary,
  },
  emptyBody: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '82%',
    paddingBottom: spacing.xl,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sheetTitle: {
    ...typography.title,
    fontSize: 18,
    color: colors.secondary,
  },
  sheetContent: {
    padding: spacing.xl,
    gap: spacing.xl,
  },
  filterSection: {
    gap: spacing.sm,
  },
  filterLabel: {
    ...typography.label,
    fontSize: 13,
    color: colors.secondary,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  chipText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  chipTextActive: {
    color: colors.primaryDark,
    fontWeight: '600',
  },
  cityInput: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    ...typography.body,
    color: colors.textPrimary,
  },
  sheetFooter: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
