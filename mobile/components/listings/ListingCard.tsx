import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '../../constants/theme';
import { formatCondition, formatListingStatus } from '../../features/listings/schemas';
import { Listing } from '../../types/api';

interface ListingCardProps {
  listing: Listing;
  onPress: () => void;
  showStatus?: boolean;
}

export function ListingCard({ listing, onPress, showStatus = false }: ListingCardProps) {
  const cover = listing.images[0]?.image_url;
  const locationLabel = [listing.locality, listing.city].filter(Boolean).join(', ');
  const isGiveaway = listing.listing_type === 'GIVEAWAY';
  const distanceLabel =
    listing.distance_km != null
      ? listing.distance_km < 1
        ? '< 1 km'
        : `${listing.distance_km.toFixed(1)} km`
      : null;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${listing.title}, ${listing.listing_type}`}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.media}>
        {cover ? (
          <Image source={{ uri: cover }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="image-outline" size={28} color={colors.textSecondary} />
          </View>
        )}
        <View
          style={[
            styles.typeBadge,
            isGiveaway ? styles.giveawayBadge : styles.swapBadge,
          ]}
        >
          <Text
            style={[
              styles.typeBadgeText,
              isGiveaway ? styles.giveawayText : styles.swapText,
            ]}
          >
            {isGiveaway ? 'FREE' : 'SWAP'}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.topRow}>
          <Text style={styles.category} numberOfLines={1}>
            {listing.category.name}
          </Text>
          {showStatus && (
            <Text
              style={[
                styles.status,
                listing.status === 'AVAILABLE'
                  ? styles.statusAvailable
                  : styles.statusMuted,
              ]}
            >
              {formatListingStatus(listing.status)}
            </Text>
          )}
        </View>

        <Text style={styles.title} numberOfLines={2}>
          {listing.title}
        </Text>

        <View style={styles.metaRow}>
          <Text style={styles.meta}>{formatCondition(listing.condition)}</Text>
          {locationLabel || distanceLabel ? (
            <View style={styles.locationWrap}>
              <Ionicons name="location-outline" size={12} color={colors.textSecondary} />
              <Text style={styles.meta} numberOfLines={1}>
                {distanceLabel ?? locationLabel}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  cardPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  media: {
    width: 112,
    height: 112,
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
  typeBadge: {
    position: 'absolute',
    top: spacing.xs + 2,
    left: spacing.xs + 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  giveawayBadge: {
    backgroundColor: colors.primary,
  },
  swapBadge: {
    backgroundColor: colors.secondary,
  },
  typeBadgeText: {
    ...typography.label,
    fontSize: 10,
  },
  giveawayText: {
    color: colors.white,
  },
  swapText: {
    color: colors.white,
  },
  body: {
    flex: 1,
    padding: spacing.md,
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  category: {
    ...typography.label,
    fontSize: 11,
    color: colors.primaryDark,
    flexShrink: 1,
  },
  status: {
    ...typography.label,
    fontSize: 10,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  statusAvailable: {
    backgroundColor: colors.primarySoft,
    color: colors.primaryDark,
  },
  statusMuted: {
    backgroundColor: colors.surfaceMuted,
    color: colors.textSecondary,
  },
  title: {
    ...typography.subtitle,
    fontSize: 15,
    color: colors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  locationWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    flexShrink: 1,
  },
  meta: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textSecondary,
  },
});
