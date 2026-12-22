import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../../components/ui/AppButton';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { colors, radius, spacing, typography } from '../../constants/theme';
import { getApiErrorMessage } from '../../services/errors';
import { fetchBlockedUsers, unblockUser } from '../../services/moderation';

export default function BlockedUsersScreen() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error, isRefetching, refetch } = useQuery({
    queryKey: ['blocked-users'],
    queryFn: fetchBlockedUsers,
  });

  const unblockMutation = useMutation({
    mutationFn: unblockUser,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['blocked-users'] });
      void queryClient.invalidateQueries({ queryKey: ['listings'] });
    },
  });

  const blocked = data?.results ?? [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Blocked Users" />
      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={blocked}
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
                  message={getApiErrorMessage(error, 'Could not load blocked users.')}
                />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.meta}>
                <Text style={styles.name}>
                  {item.blocked_user.display_name || 'Community member'}
                </Text>
                {item.blocked_user.city ? (
                  <Text style={styles.sub}>{item.blocked_user.city}</Text>
                ) : null}
              </View>
              <AppButton
                label="Unblock"
                variant="secondary"
                loading={unblockMutation.isPending}
                onPress={() => unblockMutation.mutate(item.blocked_user.id)}
              />
            </View>
          )}
          ListEmptyComponent={
            !isError ? (
              <View style={styles.emptyCard}>
                <Ionicons name="shield-checkmark-outline" size={32} color={colors.primaryDark} />
                <Text style={styles.emptyTitle}>No blocked users</Text>
                <Text style={styles.emptyBody}>
                  Users you block cannot send you new exchange requests or messages.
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  meta: {
    flex: 1,
    gap: 2,
  },
  name: {
    ...typography.subtitle,
    fontSize: 15,
    color: colors.secondary,
  },
  sub: {
    ...typography.caption,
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
