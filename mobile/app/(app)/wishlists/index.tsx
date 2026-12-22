import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../../../components/ui/AppButton';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { colors, radius, spacing, typography } from '../../../constants/theme';
import { fetchMe } from '../../../services/auth';
import { deleteWishList, fetchWishLists } from '../../../services/community';
import { getApiErrorMessage } from '../../../services/errors';

export default function WishListsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [mineOnly, setMineOnly] = useState(false);

  const { data: me } = useQuery({ queryKey: ['me'], queryFn: fetchMe });
  const { data, isLoading, isError, error, isRefetching, refetch } = useQuery({
    queryKey: ['wishlists', mineOnly],
    queryFn: () => fetchWishLists({ mine: mineOnly }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteWishList,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['wishlists'] });
    },
  });

  const items = data?.results ?? [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader
        title="Wish Lists"
        rightSlot={
          <Pressable
            onPress={() => router.push('/(app)/wishlists/create')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Add wish list item"
          >
            <Ionicons name="add-circle-outline" size={24} color={colors.primaryDark} />
          </Pressable>
        }
      />

      <View style={styles.tabsRow}>
        <Pressable
          onPress={() => setMineOnly(false)}
          style={[styles.tabPill, !mineOnly && styles.tabPillActive]}
        >
          <Text style={[styles.tabText, !mineOnly && styles.tabTextActive]}>
            Community
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setMineOnly(true)}
          style={[styles.tabPill, mineOnly && styles.tabPillActive]}
        >
          <Text style={[styles.tabText, mineOnly && styles.tabTextActive]}>
            My Wishes
          </Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={items}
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
                  message={getApiErrorMessage(error, 'Could not load wish lists.')}
                />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => {
            const isOwner = me?.id === item.user.id;
            return (
              <View style={styles.card}>
                <View style={styles.topRow}>
                  <Text style={styles.category}>{item.category.name}</Text>
                  {isOwner && (
                    <Pressable
                      onPress={() => deleteMutation.mutate(item.id)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel="Delete wish"
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.error} />
                    </Pressable>
                  )}
                </View>
                <Text style={styles.title}>{item.title}</Text>
                {item.description ? (
                  <Text style={styles.body}>{item.description}</Text>
                ) : null}
                <Text style={styles.meta}>
                  Requested by {item.user.display_name || 'neighbor'}
                  {item.user.city ? ` · ${item.user.city}` : ''}
                </Text>
              </View>
            );
          }}
          ListEmptyComponent={
            !isError ? (
              <View style={styles.emptyCard}>
                <Ionicons name="heart-outline" size={32} color={colors.primaryDark} />
                <Text style={styles.emptyTitle}>No wanted items yet</Text>
                <Text style={styles.emptyBody}>
                  Post what you need so neighbors with spare items can help.
                </Text>
                <AppButton
                  label="Post a Wish"
                  onPress={() => router.push('/(app)/wishlists/create')}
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
  tabsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  tabPill: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tabPillActive: {
    backgroundColor: colors.secondary,
    borderColor: colors.secondary,
  },
  tabText: {
    ...typography.label,
    fontSize: 12,
    color: colors.secondary,
  },
  tabTextActive: {
    color: colors.white,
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
  category: {
    ...typography.label,
    fontSize: 11,
    color: colors.primaryDark,
  },
  title: {
    ...typography.subtitle,
    fontSize: 16,
    color: colors.secondary,
  },
  body: {
    ...typography.body,
    color: colors.textPrimary,
  },
  meta: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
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
