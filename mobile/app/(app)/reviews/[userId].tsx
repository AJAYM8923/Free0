import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorBanner } from '../../../components/ui/ErrorBanner';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { colors, radius, spacing, typography } from '../../../constants/theme';
import { fetchUserReviews } from '../../../services/community';
import { getApiErrorMessage } from '../../../services/errors';

export default function UserReviewsScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { data, isLoading, isError, error, isRefetching, refetch } = useQuery({
    queryKey: ['reviews', userId],
    queryFn: () => fetchUserReviews(userId!),
    enabled: Boolean(userId),
  });

  const reviews = data?.results ?? [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Ratings & Reviews" />
      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={reviews}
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
            isError ? (
              <View style={{ marginBottom: spacing.md }}>
                <ErrorBanner
                  message={getApiErrorMessage(error, 'Could not load reviews.')}
                />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.topRow}>
                <Text style={styles.reviewer}>
                  {item.reviewer.display_name || 'Community member'}
                </Text>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Ionicons
                      key={star}
                      name={star <= item.rating ? 'star' : 'star-outline'}
                      size={15}
                      color={star <= item.rating ? colors.warning : colors.textSecondary}
                    />
                  ))}
                </View>
              </View>
              {item.comment ? <Text style={styles.comment}>{item.comment}</Text> : null}
              <Text style={styles.date}>
                {new Date(item.created_at).toLocaleDateString()}
              </Text>
            </View>
          )}
          ListEmptyComponent={
            !isError ? (
              <View style={styles.emptyCard}>
                <Ionicons name="star-outline" size={32} color={colors.primaryDark} />
                <Text style={styles.emptyTitle}>No reviews yet</Text>
                <Text style={styles.emptyBody}>
                  Reviews from completed exchanges will appear here.
                </Text>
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: spacing.lg,
    flexGrow: 1,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewer: {
    ...typography.subtitle,
    fontSize: 15,
    color: colors.secondary,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 2,
  },
  comment: {
    ...typography.body,
    color: colors.textPrimary,
  },
  date: {
    ...typography.caption,
    fontSize: 11,
    color: colors.textSecondary,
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
});
