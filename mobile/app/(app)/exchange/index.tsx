import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExchangeStatusBadge } from '../../../components/exchanges/ExchangeStatusBadge';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { colors, radius, spacing, typography } from '../../../constants/theme';
import { fetchMe } from '../../../services/auth';
import { getApiErrorMessage } from '../../../services/errors';
import { fetchExchanges } from '../../../services/exchanges';
import { ExchangeRequest } from '../../../types/api';

type Scope = 'received' | 'sent' | 'all';

const SCOPES: { value: Scope; label: string }[] = [
  { value: 'received', label: 'Received' },
  { value: 'sent', label: 'Sent' },
  { value: 'all', label: 'All' },
];

export default function ExchangesListScreen() {
  const router = useRouter();
  const [scope, setScope] = useState<Scope>('received');

  const { data: me } = useQuery({ queryKey: ['me'], queryFn: fetchMe });
  const { data, isLoading, isError, error, isRefetching, refetch } = useQuery({
    queryKey: ['exchanges', scope],
    queryFn: () => fetchExchanges(scope),
  });

  const exchanges = data?.results ?? [];

  const renderItem = ({ item }: { item: ExchangeRequest }) => {
    const isSender = me?.id === item.sender.id;
    const otherPerson = isSender ? item.receiver : item.sender;
    const cover = item.requested_item.images[0]?.image_url;

    return (
      <Pressable
        onPress={() => router.push(`/(app)/exchange/${item.id}`)}
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      >
        <View style={styles.thumbWrap}>
          {cover ? (
            <Image source={{ uri: cover }} style={styles.thumb} resizeMode="cover" />
          ) : (
            <Ionicons name="swap-horizontal-outline" size={24} color={colors.textSecondary} />
          )}
        </View>

        <View style={styles.cardBody}>
          <View style={styles.topRow}>
            <Text style={styles.typeLabel}>
              {item.request_type === 'GIVEAWAY' ? 'GIVEAWAY' : 'SWAP'}
              {isSender ? ' · Sent' : ' · Received'}
            </Text>
            <ExchangeStatusBadge status={item.status} />
          </View>

          <Text style={styles.title} numberOfLines={1}>
            {item.requested_item.title}
          </Text>

          <Text style={styles.meta} numberOfLines={1}>
            {item.offered_item
              ? `Offered: ${item.offered_item.title}`
              : `With ${otherPerson.display_name || 'neighbor'}`}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Exchange Requests" />

      <View style={styles.tabsRow}>
        {SCOPES.map((tab) => {
          const active = scope === tab.value;
          return (
            <Pressable
              key={tab.value}
              onPress={() => setScope(tab.value)}
              style={[styles.tabPill, active && styles.tabPillActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={exchanges}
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
                <ErrorBanner message={getApiErrorMessage(error, 'Could not load requests.')} />
              </View>
            ) : undefined
          }
          renderItem={renderItem}
          ListEmptyComponent={
            !isError ? (
              <View style={styles.emptyCard}>
                <Ionicons name="swap-horizontal-outline" size={32} color={colors.primaryDark} />
                <Text style={styles.emptyTitle}>No {scope} requests yet</Text>
                <Text style={styles.emptyBody}>
                  Requests you send or receive for swaps and giveaways will appear here.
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
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.md,
    alignItems: 'center',
  },
  cardPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  thumbWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  cardBody: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  typeLabel: {
    ...typography.label,
    fontSize: 10,
    color: colors.textSecondary,
  },
  title: {
    ...typography.subtitle,
    fontSize: 15,
    color: colors.textPrimary,
  },
  meta: {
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
