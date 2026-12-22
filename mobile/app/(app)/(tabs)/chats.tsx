import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../../../components/ui/AppButton';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';
import { colors, fonts, radius, spacing, typography } from '../../../constants/theme';
import { fetchConversations } from '../../../services/chats';
import { getApiErrorMessage } from '../../../services/errors';
import { Conversation } from '../../../types/api';

const AVATAR_BG = [colors.avatarAmber, colors.mint, colors.avatarLavender];

function formatShortTime(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  }
  return date.toLocaleDateString([], { weekday: 'short' });
}

export default function ChatsTabScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);

  const { data, isLoading, isError, error, isRefetching, refetch } = useQuery({
    queryKey: ['conversations'],
    queryFn: fetchConversations,
    refetchInterval: 15_000,
  });

  const allConversations = data?.results ?? [];
  const unreadTotal = allConversations.filter((c) => c.unread_count > 0).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allConversations.filter((c) => {
      if (unreadOnly && c.unread_count <= 0) return false;
      if (!q) return true;
      return (
        c.other_user.display_name.toLowerCase().includes(q) ||
        c.item_title.toLowerCase().includes(q) ||
        (c.last_message_content ?? '').toLowerCase().includes(q)
      );
    });
  }, [allConversations, search, unreadOnly]);

  const renderItem = ({ item, index }: { item: Conversation; index: number }) => {
    const initials = (item.other_user.display_name || 'N')
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    const isUnread = item.unread_count > 0;

    return (
      <Pressable
        onPress={() => router.push(`/(app)/chat/${item.id}`)}
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      >
        {item.other_user.avatar_url ? (
          <Image source={{ uri: item.other_user.avatar_url }} style={styles.avatarImg} />
        ) : (
          <View
            style={[
              styles.avatarCircle,
              { backgroundColor: AVATAR_BG[index % AVATAR_BG.length] },
            ]}
          >
            <Text style={styles.avatarInitials}>{initials}</Text>
          </View>
        )}

        <View style={styles.body}>
          <View style={styles.topLine}>
            <Text style={styles.name} numberOfLines={1}>
              {item.other_user.display_name || 'Neighbour'}
            </Text>
            <Text style={styles.time}>
              {formatShortTime(item.last_message_at ?? item.updated_at)}
            </Text>
          </View>

          <View style={styles.itemLine}>
            {item.item_thumbnail_url ? (
              <Image source={{ uri: item.item_thumbnail_url }} style={styles.itemThumb} />
            ) : (
              <View style={styles.itemThumbFallback}>
                <Ionicons name="cube-outline" size={12} color={colors.primary} />
              </View>
            )}
            <Text style={styles.itemTitle} numberOfLines={1}>
              {item.item_title}
            </Text>
          </View>

          <View style={styles.bottomLine}>
            <Text
              style={[styles.preview, isUnread && styles.previewUnread]}
              numberOfLines={1}
            >
              {item.last_message_content || 'Say hello to arrange handover'}
            </Text>
            {isUnread && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>{item.unread_count}</Text>
              </View>
            )}
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBlock}>
        <Text style={styles.pageTitle}>Chats</Text>

        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={20} color={colors.textSecondary} />
          <TextInput
            placeholder="Search conversations"
            placeholderTextColor={colors.textSecondary}
            value={search}
            onChangeText={setSearch}
            style={styles.searchInput}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close" size={18} color={colors.textPrimary} />
            </Pressable>
          )}
        </View>

        <View style={styles.chipsRow}>
          <Pressable
            onPress={() => setUnreadOnly(false)}
            style={[styles.chip, !unreadOnly && styles.chipActive]}
          >
            <Text style={[styles.chipText, !unreadOnly && styles.chipTextActive]}>
              All chats
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setUnreadOnly(true)}
            style={[styles.chip, unreadOnly && styles.chipActive]}
          >
            <Text style={[styles.chipText, unreadOnly && styles.chipTextActive]}>
              Unread ({unreadTotal})
            </Text>
          </Pressable>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            isError ? (
              <View style={{ gap: spacing.sm, marginBottom: spacing.md }}>
                <ErrorBanner
                  message={getApiErrorMessage(error, 'Could not load conversations.')}
                />
                <AppButton label="Try again" variant="secondary" onPress={() => void refetch()} />
              </View>
            ) : undefined
          }
          renderItem={renderItem}
          ListEmptyComponent={
            !isError ? (
              <View style={styles.emptyWrap}>
                <View style={styles.emptyIconCircle}>
                  <Ionicons name="chatbubbles-outline" size={36} color={colors.primary} />
                </View>
                <Text style={styles.emptyTitle}>
                  {unreadOnly ? 'No unread chats' : 'No conversations yet'}
                </Text>
                <Text style={styles.emptyBody}>
                  {unreadOnly
                    ? 'You are all caught up on your messages.'
                    : 'When an exchange request is accepted, a private chat opens here.'}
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
  topBlock: {
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.lg,
  },
  pageTitle: {
    ...typography.display,
    color: colors.textPrimary,
  },
  searchBox: {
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
  chipsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 42,
    justifyContent: 'center',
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md + 2,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowPressed: {
    opacity: 0.78,
  },
  avatarImg: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.textPrimary,
  },
  body: {
    flex: 1,
    gap: 4,
  },
  topLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: {
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 21,
    color: colors.textPrimary,
    flex: 1,
  },
  time: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  itemLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemThumb: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: colors.surfaceMuted,
  },
  itemThumbFallback: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.primary,
    flex: 1,
  },
  bottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  preview: {
    ...typography.caption,
    fontSize: 15,
    color: colors.textSecondary,
    flex: 1,
  },
  previewUnread: {
    fontFamily: fonts.bold,
    color: colors.textPrimary,
  },
  unreadBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.white,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: spacing.xxl * 1.5,
    gap: spacing.md,
  },
  emptyIconCircle: {
    width: 88,
    height: 88,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  emptyBody: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 290,
  },
});
