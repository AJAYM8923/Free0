import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ReportModal } from '../../../components/moderation/ReportModal';
import { AppButton } from '../../../components/ui/AppButton';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { colors, radius, spacing, typography } from '../../../constants/theme';
import { formatCondition, formatListingStatus } from '../../../features/listings/schemas';
import { fetchMe } from '../../../services/auth';
import { getApiErrorMessage } from '../../../services/errors';
import { deleteListing, fetchListingDetail, updateListing } from '../../../services/listings';
import { blockUser } from '../../../services/moderation';

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [blockConfirmOpen, setBlockConfirmOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const { data: me } = useQuery({
    queryKey: ['me'],
    queryFn: fetchMe,
  });

  const {
    data: listing,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['listings', 'detail', id],
    queryFn: () => fetchListingDetail(id!),
    enabled: Boolean(id),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: (nextStatus: 'AVAILABLE' | 'INACTIVE') =>
      updateListing(id!, { status: nextStatus }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['listings', 'detail', id], updated);
      void queryClient.invalidateQueries({ queryKey: ['listings'] });
    },
    onError: (err) => {
      setActionError(getApiErrorMessage(err, 'Could not update listing status.'));
    },
  });

  const removeMutation = useMutation({
    mutationFn: () => deleteListing(id!),
    onSuccess: () => {
      setConfirmRemoveOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['listings'] });
      router.replace('/(app)/my-listings');
    },
    onError: (err) => {
      setConfirmRemoveOpen(false);
      setActionError(getApiErrorMessage(err, 'Could not remove listing.'));
    },
  });

  const blockMutation = useMutation({
    mutationFn: () => blockUser(listing!.owner.id),
    onSuccess: () => {
      setBlockConfirmOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['listings'] });
      void queryClient.invalidateQueries({ queryKey: ['blocked-users'] });
      router.replace('/(app)/(tabs)');
    },
    onError: (err) => {
      setBlockConfirmOpen(false);
      setActionError(getApiErrorMessage(err, 'Could not block user.'));
    },
  });

  const isOwner = Boolean(me && listing && me.id === listing.owner.id);
  const locationLabel = listing
    ? [listing.locality, listing.city].filter(Boolean).join(', ')
    : '';
  const canOwnerModify =
    isOwner &&
    listing &&
    (listing.status === 'AVAILABLE' || listing.status === 'INACTIVE');

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Item Details" />

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : isError || !listing ? (
        <View style={styles.errorWrap}>
          <ErrorBanner message={getApiErrorMessage(error, 'Listing not found.')} />
          <AppButton label="Back to Home" variant="secondary" onPress={() => router.back()} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.container}>
          {actionSuccess && (
            <View style={{ paddingHorizontal: spacing.xl }}>
              <ErrorBanner tone="success" message={actionSuccess} />
            </View>
          )}
          {actionError && (
            <View style={{ paddingHorizontal: spacing.xl }}>
              <ErrorBanner message={actionError} />
            </View>
          )}

          {listing.images.length > 0 ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              style={styles.gallery}
            >
              {listing.images.map((img) => (
                <Image
                  key={img.id}
                  source={{ uri: img.image_url }}
                  style={styles.heroImage}
                  resizeMode="cover"
                />
              ))}
            </ScrollView>
          ) : (
            <View style={styles.placeholderHero}>
              <Ionicons name="image-outline" size={42} color={colors.textSecondary} />
              <Text style={styles.placeholderText}>No photos added</Text>
            </View>
          )}

          <View style={styles.body}>
            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.badge,
                  listing.listing_type === 'GIVEAWAY'
                    ? styles.giveawayBadge
                    : styles.swapBadge,
                ]}
              >
                <Text style={styles.badgeTextLight}>
                  {listing.listing_type === 'GIVEAWAY' ? 'GIVEAWAY' : 'SWAP'}
                </Text>
              </View>
              <View style={[styles.badge, styles.neutralBadge]}>
                <Text style={styles.badgeTextDark}>{listing.category.name}</Text>
              </View>
              <View style={[styles.badge, styles.neutralBadge]}>
                <Text style={styles.badgeTextDark}>{formatCondition(listing.condition)}</Text>
              </View>
              {isOwner && (
                <View style={[styles.badge, styles.statusBadge]}>
                  <Text style={styles.statusBadgeText}>
                    {formatListingStatus(listing.status)}
                  </Text>
                </View>
              )}
            </View>

            <Text style={styles.title}>{listing.title}</Text>

            {locationLabel ? (
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.locationText}>{locationLabel}</Text>
              </View>
            ) : null}

            <Text style={styles.description}>{listing.description}</Text>

            <View style={styles.ownerCard}>
              <View style={styles.ownerAvatar}>
                <Text style={styles.ownerAvatarText}>
                  {(listing.owner.display_name || 'F').slice(0, 2).toUpperCase()}
                </Text>
              </View>
              <View style={styles.ownerMeta}>
                <Text style={styles.ownerName}>
                  {listing.owner.display_name || 'Free0 Member'}
                </Text>
                <Text style={styles.ownerSub}>
                  {[listing.owner.locality, listing.owner.city].filter(Boolean).join(', ') ||
                    'Community member'}
                </Text>
              </View>
            </View>

            {canOwnerModify ? (
              <View style={styles.ownerActions}>
                <AppButton
                  label="Edit Listing"
                  onPress={() => router.push(`/(app)/listing/edit/${listing.id}`)}
                />
                <AppButton
                  label={
                    listing.status === 'AVAILABLE' ? 'Pause Listing' : 'Mark Available'
                  }
                  variant="secondary"
                  loading={toggleStatusMutation.isPending}
                  onPress={() => {
                    setActionError(null);
                    toggleStatusMutation.mutate(
                      listing.status === 'AVAILABLE' ? 'INACTIVE' : 'AVAILABLE',
                    );
                  }}
                />
                <AppButton
                  label="Remove Listing"
                  variant="danger"
                  onPress={() => setConfirmRemoveOpen(true)}
                />
              </View>
            ) : !isOwner && listing.status === 'AVAILABLE' ? (
              <View style={styles.ownerActions}>
                <AppButton
                  label={
                    listing.listing_type === 'GIVEAWAY'
                      ? 'Request Giveaway'
                      : 'Request Swap'
                  }
                  onPress={() => router.push(`/(app)/exchange/request/${listing.id}`)}
                />
                <AppButton
                  label="Report Listing"
                  variant="ghost"
                  onPress={() => setReportOpen(true)}
                />
                <AppButton
                  label="Block User"
                  variant="ghost"
                  onPress={() => setBlockConfirmOpen(true)}
                />
              </View>
            ) : !isOwner ? (
              <View style={styles.exchangeNote}>
                <Ionicons name="information-circle-outline" size={18} color={colors.primaryDark} />
                <Text style={styles.exchangeNoteText}>
                  This item is currently {formatListingStatus(listing.status).toLowerCase()}.
                </Text>
              </View>
            ) : null}
          </View>
        </ScrollView>
      )}

      <ReportModal
        visible={reportOpen}
        title="Report listing"
        reportedListingId={listing?.id}
        reportedUserId={listing?.owner.id}
        onClose={() => setReportOpen(false)}
        onSubmitted={() => {
          setActionError(null);
          setActionSuccess('Report submitted. Thank you for keeping Free0 safe.');
        }}
      />

      <Modal
        visible={blockConfirmOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setBlockConfirmOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Block user?</Text>
            <Text style={styles.modalBody}>
              You will no longer see each other’s listings or be able to start new
              exchanges or messages.
            </Text>
            <View style={styles.modalActions}>
              <AppButton
                label="Cancel"
                variant="secondary"
                onPress={() => setBlockConfirmOpen(false)}
                disabled={blockMutation.isPending}
              />
              <AppButton
                label="Block User"
                variant="danger"
                loading={blockMutation.isPending}
                onPress={() => blockMutation.mutate()}
              />
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={confirmRemoveOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmRemoveOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Remove listing?</Text>
            <Text style={styles.modalBody}>
              This hides the listing from Free0 while keeping any future exchange
              history intact.
            </Text>
            <View style={styles.modalActions}>
              <AppButton
                label="Cancel"
                variant="secondary"
                onPress={() => setConfirmRemoveOpen(false)}
                disabled={removeMutation.isPending}
              />
              <AppButton
                label="Remove"
                variant="danger"
                loading={removeMutation.isPending}
                onPress={() => removeMutation.mutate()}
              />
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorWrap: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
  container: {
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  gallery: {
    height: 280,
    backgroundColor: colors.surfaceMuted,
  },
  heroImage: {
    width: 360,
    height: 280,
  },
  placeholderHero: {
    height: 200,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  placeholderText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  body: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.lg,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  badge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  giveawayBadge: {
    backgroundColor: colors.primary,
  },
  swapBadge: {
    backgroundColor: colors.secondary,
  },
  neutralBadge: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusBadge: {
    backgroundColor: colors.primarySoft,
  },
  badgeTextLight: {
    ...typography.label,
    fontSize: 11,
    color: colors.white,
  },
  badgeTextDark: {
    ...typography.label,
    fontSize: 11,
    color: colors.secondary,
  },
  statusBadgeText: {
    ...typography.label,
    fontSize: 11,
    color: colors.primaryDark,
  },
  title: {
    ...typography.title,
    fontSize: 24,
    color: colors.secondary,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: -spacing.sm,
  },
  locationText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  description: {
    ...typography.body,
    color: colors.textPrimary,
  },
  ownerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  ownerAvatar: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ownerAvatarText: {
    ...typography.subtitle,
    color: colors.primaryDark,
  },
  ownerMeta: {
    flex: 1,
    gap: 2,
  },
  ownerName: {
    ...typography.subtitle,
    fontSize: 15,
    color: colors.textPrimary,
  },
  ownerSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  ownerActions: {
    gap: spacing.sm,
  },
  exchangeNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  exchangeNoteText: {
    ...typography.caption,
    color: colors.primaryDark,
    flex: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  modalTitle: {
    ...typography.title,
    color: colors.secondary,
  },
  modalBody: {
    ...typography.body,
    color: colors.textSecondary,
  },
  modalActions: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
