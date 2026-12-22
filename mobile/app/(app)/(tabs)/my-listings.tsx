import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListingCard } from '../../../components/listings/ListingCard';
import { AppButton } from '../../../components/ui/AppButton';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';
import { colors, radius, spacing, typography } from '../../../constants/theme';
import { getApiErrorMessage } from '../../../services/errors';
import { fetchMyListings } from '../../../services/listings';

export default function MyListingsScreen() {
  const router = useRouter();
  const { data, isLoading, isError, error, isRefetching, refetch } = useQuery({
    queryKey: ['listings', 'my'],
    queryFn: () => fetchMyListings(),
  });

  const listings = data?.results ?? [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Items</Text>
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
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
              {isError && (
                <ErrorBanner
                  message={getApiErrorMessage(error, 'Could not load your listings.')}
                />
              )}
              <AppButton
                label="View Exchange Requests"
                variant="secondary"
                onPress={() => router.push('/(app)/exchange')}
              />
            </View>
          }
          renderItem={({ item }) => (
            <ListingCard
              listing={item}
              showStatus
              onPress={() => router.push(`/(app)/listing/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            !isError ? (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="albums-outline" size={28} color={colors.primaryDark} />
                </View>
                <Text style={styles.emptyTitle}>Nothing posted yet</Text>
                <Text style={styles.emptyBody}>
                  Items you post for swap or giveaway will appear here so you can
                  edit, pause, or remove them anytime.
                </Text>
                <AppButton
                  label="Create Your First Listing"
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
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerTitle: {
    ...typography.title,
    fontSize: 20,
    color: colors.secondary,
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
  emptyCard: {
    marginTop: spacing.xxl,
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
