import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing } from '../../constants/theme';
import { formatCondition } from '../../features/listings/schemas';
import { Listing } from '../../types/api';

interface ListingGridCardProps {
  listing: Listing;
  onPress: () => void;
}

export function ListingGridCard({ listing, onPress }: ListingGridCardProps) {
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
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.media}>
        {cover ? (
          <Image source={{ uri: cover }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="image-outline" size={32} color={colors.textSecondary} />
          </View>
        )}
        <View style={[styles.badge, isFree ? styles.freeBadge : styles.swapBadge]}>
          <Text style={styles.badgeText}>{isFree ? 'Free' : 'Swap'}</Text>
        </View>
      </View>

      <Text style={styles.title} numberOfLines={1}>
        {listing.title}
      </Text>
      <Text style={styles.meta} numberOfLines={1}>
        {metaParts.join(' · ')}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    gap: 6,
  },
  pressed: {
    opacity: 0.86,
  },
  media: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: spacing.sm + 2,
    left: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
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
    marginTop: 2,
  },
  meta: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
});
