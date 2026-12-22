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

import { ListingRowCard } from '../../../components/listings/ListingRowCard';
import { AppButton } from '../../../components/ui/AppButton';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';
import { colors, fonts, radius, spacing, typography } from '../../../constants/theme';
import { CONDITION_OPTIONS } from '../../../features/listings/schemas';
import { fetchMe } from '../../../services/auth';
import { getApiErrorMessage } from '../../../services/errors';
import {
  fetchCategories,
  fetchListings,
  fetchNearbyListings,
} from '../../../services/listings';
import { CoarseCoordinates, getApproximateLocation } from '../../../services/location';
import { ItemCondition, ListingType } from '../../../types/api';

const RADIUS_OPTIONS = [1, 5, 10, 25, 50, 100] as const;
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
  const [radiusKm, setRadiusKm] = useState<number>(5);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [filterOpen, setFilterOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);

  const { data: me } = useQuery({ queryKey: ['me'], queryFn: fetchMe });
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  useEffect(() => {
    if (params.category) setCategory(params.category);
  }, [params.category]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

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
      return fetchListings({ ...common, ordering });
    },
    getNextPageParam: (lastPage, allPages) =>
      lastPage.next ? allPages.length + 1 : undefined,
  });

  const listings = data?.pages.flatMap((page) => page.results) ?? [];
  const totalCount = data?.pages[0]?.count ?? 0;

  const displayArea =
    city.trim() || [me?.locality, me?.city].filter(Boolean).join(', ') || 'Select area';

  const nextLargerRadius = RADIUS_OPTIONS.find((r) => r > radiusKm);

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

  const activeFilters = Boolean(
    debouncedSearch || category || listingType || condition || city.trim() || nearbyCoords,
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBlock}>
        <View style={styles.titleRow}>
          <Text style={styles.pageTitle}>Explore</Text>
          <Pressable
            onPress={() => setFilterOpen(true)}
            style={styles.locationBtn}
            accessibilityRole="button"
          >
            <Ionicons name="location-outline" size={16} color={colors.primary} />
            <Text style={styles.locationText} numberOfLines={1}>
              {displayArea}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.primary} />
          </Pressable>
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={20} color={colors.textSecondary} />
            <TextInput
              placeholder="Search items near you"
              placeholderTextColor={colors.textSecondary}
              value={searchInput}
              onChangeText={setSearchInput}
              returnKeyType="search"
              style={styles.searchInput}
            />
            {searchInput.length > 0 && (
              <Pressable onPress={() => setSearchInput('')} hitSlop={8}>
                <Ionicons name="close" size={20} color={colors.textPrimary} />
              </Pressable>
            )}
          </View>

          <Pressable
            onPress={() => setFilterOpen(true)}
            style={styles.filterBtn}
            accessibilityRole="button"
            accessibilityLabel="Open filters"
          >
            <Ionicons name="options-outline" size={22} color={colors.primary} />
          </Pressable>
        </View>

        <View style={styles.chipsRow}>
          <Pressable
            onPress={() => void toggleNearby()}
            style={[styles.chip, nearbyCoords && styles.chipActive]}
          >
            {locating ? (
              <ActivityIndicator size="small" color={nearbyCoords ? colors.white : colors.primary} />
            ) : (
              <Ionicons
                name="location-outline"
                size={15}
                color={nearbyCoords ? colors.white : colors.textPrimary}
              />
            )}
            <Text style={[styles.chipText, nearbyCoords && styles.chipTextActive]}>
              {nearbyCoords ? `${radiusKm} km` : 'Nearby'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setListingType(listingType === 'SWAP' ? undefined : 'SWAP')}
            style={[styles.chip, listingType === 'SWAP' && styles.chipActive]}
          >
            <Text style={[styles.chipText, listingType === 'SWAP' && styles.chipTextActive]}>
              Swap
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setListingType(listingType === 'GIVEAWAY' ? undefined : 'GIVEAWAY')}
            style={[styles.chip, listingType === 'GIVEAWAY' && styles.chipActive]}
          >
            <Text
              style={[styles.chipText, listingType === 'GIVEAWAY' && styles.chipTextActive]}
            >
              Giveaway
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setCatOpen(true)}
            style={[styles.chipIcon, category && styles.chipActive]}
            accessibilityRole="button"
            accessibilityLabel="Select category"
          >
            <Ionicons
              name="grid-outline"
              size={18}
              color={category ? colors.white : colors.textPrimary}
            />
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
            <View style={{ gap: spacing.sm, marginBottom: spacing.xs }}>
              {locationError && <ErrorBanner tone="warning" message={locationError} />}
              {isError && (
                <View style={{ gap: spacing.sm }}>
                  <ErrorBanner
                    message={getApiErrorMessage(error, 'Could not load results.')}
                  />
                  <AppButton label="Try again" variant="secondary" onPress={() => void refetch()} />
                </View>
              )}
              {!isError && listings.length > 0 && (
                <View style={styles.countRow}>
                  <Text style={styles.countTitle}>
                    {totalCount} {totalCount === 1 ? 'item' : 'items'}
                    {nearbyCoords ? ' nearby' : ''}
                  </Text>
                  <Pressable
                    onPress={() => setFilterOpen(true)}
                    style={styles.sortBtn}
                    hitSlop={8}
                  >
                    <Text style={styles.sortText}>
                      {nearbyCoords
                        ? 'Nearest'
                        : ordering === '-created_at'
                          ? 'Newest'
                          : ordering === 'title'
                            ? 'A–Z'
                            : 'Oldest'}
                    </Text>
                    <Ionicons name="chevron-down" size={14} color={colors.textPrimary} />
                  </Pressable>
                </View>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <ListingRowCard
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
              <View style={styles.emptyWrap}>
                <View style={styles.emptyIconCircle}>
                  <Ionicons name="search-outline" size={40} color={colors.primary} />
                </View>
                <Text style={styles.emptyTitle}>
                  {debouncedSearch
                    ? `No “${debouncedSearch}”${nearbyCoords ? ` within ${radiusKm} km` : ' found'}`
                    : 'No matching items'}
                </Text>
                <Text style={styles.emptyBody}>
                  Try a wider area or search for something else nearby.
                </Text>
                {nearbyCoords && nextLargerRadius ? (
                  <View style={{ width: '100%', maxWidth: 280 }}>
                    <AppButton
                      label={`Search within ${nextLargerRadius} km`}
                      onPress={() => setRadiusKm(nextLargerRadius)}
                    />
                  </View>
                ) : null}
                {activeFilters ? (
                  <AppButton
                    label="Clear search and filters"
                    variant="ghost"
                    onPress={clearAllFilters}
                  />
                ) : null}
              </View>
            ) : undefined
          }
        />
      )}

      <Modal
        visible={catOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCatOpen(false)}
      >
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Categories</Text>
              <Pressable onPress={() => setCatOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>
            <View style={styles.modalChipWrap}>
              <Pressable
                onPress={() => {
                  setCategory(undefined);
                  setCatOpen(false);
                }}
                style={[styles.modalChip, !category && styles.chipActive]}
              >
                <Text style={[styles.chipText, !category && styles.chipTextActive]}>
                  All categories
                </Text>
              </Pressable>
              {categories.map((cat) => {
                const active = category === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => {
                      setCategory(active ? undefined : cat.id);
                      setCatOpen(false);
                    }}
                    style={[styles.modalChip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={filterOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterOpen(false)}
      >
        <View style={styles.sheetBackdrop}>
          <View style={[styles.sheet, { maxHeight: '84%' }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Filters</Text>
              <Pressable onPress={() => setFilterOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={{ gap: spacing.xl }}>
              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Condition</Text>
                <View style={styles.modalChipWrap}>
                  {CONDITION_OPTIONS.map((opt) => {
                    const active = condition === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => setCondition(active ? undefined : opt.value)}
                        style={[styles.modalChip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Locality / City</Text>
                <TextInput
                  placeholder="e.g. Kochi, Kozhikode"
                  placeholderTextColor={colors.textSecondary}
                  value={city}
                  onChangeText={setCity}
                  style={styles.cityInput}
                />
              </View>

              {nearbyCoords && (
                <View style={styles.filterGroup}>
                  <Text style={styles.filterLabel}>Distance radius</Text>
                  <View style={styles.modalChipWrap}>
                    {RADIUS_OPTIONS.map((km) => {
                      const active = radiusKm === km;
                      return (
                        <Pressable
                          key={km}
                          onPress={() => setRadiusKm(km)}
                          style={[styles.modalChip, active && styles.chipActive]}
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
                <View style={styles.filterGroup}>
                  <Text style={styles.filterLabel}>Sort by</Text>
                  <View style={styles.modalChipWrap}>
                    {(
                      [
                        { value: '-created_at', label: 'Newest first' },
                        { value: 'created_at', label: 'Oldest first' },
                        { value: 'title', label: 'Title (A–Z)' },
                      ] as const
                    ).map((opt) => {
                      const active = ordering === opt.value;
                      return (
                        <Pressable
                          key={opt.value}
                          onPress={() => setOrdering(opt.value)}
                          style={[styles.modalChip, active && styles.chipActive]}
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

            <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
              <AppButton label="Show results" onPress={() => setFilterOpen(false)} />
              <AppButton label="Reset filters" variant="ghost" onPress={clearAllFilters} />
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
  topBlock: {
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  pageTitle: {
    ...typography.display,
    color: colors.textPrimary,
  },
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: 180,
    minHeight: 36,
  },
  locationText: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.primary,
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
  searchInput: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    paddingVertical: 0,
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
    alignItems: 'center',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipIcon: {
    width: 44,
    height: 42,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: spacing.gutter,
    paddingBottom: 32,
    flexGrow: 1,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  countTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 36,
  },
  sortText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  footerLoader: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: spacing.xxl * 1.5,
    gap: spacing.md,
  },
  emptyIconCircle: {
    width: 96,
    height: 96,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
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
    maxWidth: 280,
    marginBottom: spacing.sm,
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
  sheetTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  filterGroup: {
    gap: spacing.sm,
  },
  filterLabel: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  modalChipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  modalChip: {
    minHeight: 42,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cityInput: {
    minHeight: 54,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    ...typography.body,
    color: colors.textPrimary,
  },
});
