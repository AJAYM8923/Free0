import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing } from '../../constants/theme';
import { formatCondition } from '../../features/listings/schemas';
import { Listing } from '../../types/api';

interface ListingRowCardProps {
  listing: Listing;
  onPress: () => void;
}

export function ListingRowCard({ listing, onPress }: ListingRowCardProps) {
  const cover = listing.images[0]?.image_url;
  const isFree = listing.listing_type === 'GIVEAWAY';
  const distanceText =
    listing.distance_km != null
      ? listing.distance_km < 1
        ? '< 1 km away'
        : `${listing.distance_km.toFixed(1)} km away`
      : null;
  const metaParts = [distanceText, formatCondition(listing.condition)].filter(Boolean);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${listing.title}, ${isFree ? 'Free' : 'Swap'}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.media}>
        {cover ? (
          <Image source={{ uri: cover }} style={styles.image} resizeMode="cover" />
        ) : (
          <Ionicons name="image-outline" size={26} color={colors.textSecondary} />
        )}
      </View>

      <View style={styles.copy}>
        <View style={[styles.badge, isFree ? styles.freeBadge : styles.swapBadge]}>
          <Text style={styles.badgeText}>{isFree ? 'Free' : 'Swap'}</Text>
        </View>
        <Text style={styles.title} numberOfLines={1}>
          {listing.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {metaParts.join(' · ')}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={20} color={colors.textPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pressed: {
    opacity: 0.8,
  },
  media: {
    width: 86,
    height: 86,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  copy: {
    flex: 1,
    gap: 4,
    alignItems: 'flex-start',
  },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: radius.pill,
    marginBottom: 2,
  },
  swapBadge: {
    backgroundColor: colors.swap,
  },
  freeBadge: {
    backgroundColor: colors.free,
  },
  badgeText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.textPrimary,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 21,
    color: colors.textPrimary,
  },
  meta: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
});
