import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExchangeStatusBadge } from '../../../components/exchanges/ExchangeStatusBadge';
import { AppButton } from '../../../components/ui/AppButton';
import { AppInput } from '../../../components/ui/AppInput';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { colors, radius, spacing, typography } from '../../../constants/theme';
import { fetchMe } from '../../../services/auth';
import { submitReview } from '../../../services/community';
import { getApiErrorMessage } from '../../../services/errors';
import {
  acceptExchange,
  cancelExchange,
  confirmExchangeComplete,
  disputeExchange,
  fetchExchangeDetail,
  rejectExchange,
} from '../../../services/exchanges';

export default function ExchangeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [banner, setBanner] = useState<{ tone: 'error' | 'success'; message: string } | null>(
    null,
  );
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const { data: me } = useQuery({ queryKey: ['me'], queryFn: fetchMe });
  const {
    data: exchange,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['exchanges', 'detail', id],
    queryFn: () => fetchExchangeDetail(id!),
    enabled: Boolean(id),
  });

  const refreshAll = (updated?: unknown) => {
    if (updated) {
      queryClient.setQueryData(['exchanges', 'detail', id], updated);
    }
    void queryClient.invalidateQueries({ queryKey: ['exchanges'] });
    void queryClient.invalidateQueries({ queryKey: ['listings'] });
    void queryClient.invalidateQueries({ queryKey: ['me'] });
  };

  const makeAction = (fn: () => Promise<unknown>, successMessage: string) =>
    useMutation({
      mutationFn: fn,
      onSuccess: (updated) => {
        refreshAll(updated);
        setBanner({ tone: 'success', message: successMessage });
      },
      onError: (err) => {
        setBanner({ tone: 'error', message: getApiErrorMessage(err) });
      },
    });

  const acceptMutation = makeAction(() => acceptExchange(id!), 'Exchange accepted! Items are now reserved.');
  const rejectMutation = makeAction(() => rejectExchange(id!), 'Request rejected.');
  const cancelMutation = makeAction(() => cancelExchange(id!), 'Exchange cancelled.');
  const completeMutation = makeAction(() => confirmExchangeComplete(id!), 'Confirmation recorded.');
  const disputeMutation = useMutation({
    mutationFn: () => disputeExchange(id!, disputeReason),
    onSuccess: (updated) => {
      setDisputeOpen(false);
      setDisputeReason('');
      refreshAll(updated);
      setBanner({ tone: 'success', message: 'Exchange flagged as disputed.' });
    },
    onError: (err) => {
      setBanner({ tone: 'error', message: getApiErrorMessage(err) });
    },
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      submitReview({
        exchange_request: id!,
        rating,
        comment: reviewComment.trim(),
      }),
    onSuccess: () => {
      setReviewOpen(false);
      setReviewComment('');
      refreshAll();
      setBanner({ tone: 'success', message: 'Thanks for leaving a review!' });
    },
    onError: (err) => {
      setReviewOpen(false);
      setBanner({ tone: 'error', message: getApiErrorMessage(err) });
    },
  });

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader title="Exchange" />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !exchange) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader title="Exchange" />
        <View style={styles.container}>
          <ErrorBanner message={getApiErrorMessage(error, 'Exchange not found.')} />
          <AppButton label="Go Back" variant="secondary" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  const isSender = me?.id === exchange.sender.id;
  const isReceiver = me?.id === exchange.receiver.id;
  const alreadyConfirmed = isSender
    ? Boolean(exchange.sender_confirmed_at)
    : Boolean(exchange.receiver_confirmed_at);
  const canConfirm =
    exchange.status === 'ACCEPTED' || exchange.status === 'AWAITING_CONFIRMATION';
  const canCancel =
    (exchange.status === 'PENDING' && isSender) ||
    exchange.status === 'ACCEPTED' ||
    exchange.status === 'AWAITING_CONFIRMATION';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title={exchange.request_type === 'SWAP' ? 'Swap Details' : 'Giveaway Details'} />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.statusRow}>
          <Text style={styles.typePill}>{exchange.request_type}</Text>
          <ExchangeStatusBadge status={exchange.status} />
        </View>

        {banner && <ErrorBanner tone={banner.tone} message={banner.message} />}

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Requested item</Text>
          <Text style={styles.cardTitle}>{exchange.requested_item.title}</Text>
          <Text style={styles.cardMeta}>
            Owner: {exchange.receiver.display_name || 'Member'} ·{' '}
            {[exchange.requested_item.locality, exchange.requested_item.city]
              .filter(Boolean)
              .join(', ')}
          </Text>
        </View>

        {exchange.offered_item && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Offered in swap</Text>
            <Text style={styles.cardTitle}>{exchange.offered_item.title}</Text>
            <Text style={styles.cardMeta}>
              Owner: {exchange.sender.display_name || 'Member'} ·{' '}
              {[exchange.offered_item.locality, exchange.offered_item.city]
                .filter(Boolean)
                .join(', ')}
            </Text>
          </View>
        )}

        {exchange.message ? (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Message</Text>
            <Text style={styles.bodyText}>{exchange.message}</Text>
          </View>
        ) : null}

        {exchange.status === 'DISPUTED' && (
          <ErrorBanner
            tone="warning"
            message={
              exchange.dispute_reason
                ? `Disputed: ${exchange.dispute_reason}`
                : 'This exchange is disputed and cannot auto-complete.'
            }
          />
        )}

        {(exchange.status === 'ACCEPTED' ||
          exchange.status === 'AWAITING_CONFIRMATION' ||
          exchange.status === 'COMPLETED') && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Completion confirmations</Text>
            <View style={styles.confirmRow}>
              <Ionicons
                name={exchange.sender_confirmed_at ? 'checkmark-circle' : 'ellipse-outline'}
                size={20}
                color={exchange.sender_confirmed_at ? colors.success : colors.textSecondary}
              />
              <Text style={styles.bodyText}>
                {exchange.sender.display_name || 'Sender'} (Requester)
              </Text>
            </View>
            <View style={styles.confirmRow}>
              <Ionicons
                name={exchange.receiver_confirmed_at ? 'checkmark-circle' : 'ellipse-outline'}
                size={20}
                color={exchange.receiver_confirmed_at ? colors.success : colors.textSecondary}
              />
              <Text style={styles.bodyText}>
                {exchange.receiver.display_name || 'Receiver'} (Owner)
              </Text>
            </View>
          </View>
        )}

        <View style={styles.actions}>
          {exchange.conversation_id && (
            <AppButton
              label="Open Chat"
              onPress={() => router.push(`/(app)/chat/${exchange.conversation_id}`)}
            />
          )}

          {exchange.status === 'PENDING' && isReceiver && (
            <>
              <AppButton
                label="Accept Request"
                loading={acceptMutation.isPending}
                onPress={() => acceptMutation.mutate()}
              />
              <AppButton
                label="Reject Request"
                variant="danger"
                loading={rejectMutation.isPending}
                onPress={() => rejectMutation.mutate()}
              />
            </>
          )}

          {canConfirm && !alreadyConfirmed && (
            <AppButton
              label="Confirm Exchange Completed"
              loading={completeMutation.isPending}
              onPress={() => completeMutation.mutate()}
            />
          )}

          {canCancel && (
            <AppButton
              label="Cancel Exchange"
              variant="secondary"
              loading={cancelMutation.isPending}
              onPress={() => cancelMutation.mutate()}
            />
          )}

          {exchange.status === 'COMPLETED' && (
            <AppButton
              label="Leave a Review"
              variant="secondary"
              onPress={() => setReviewOpen(true)}
            />
          )}

          {canConfirm && (
            <AppButton
              label="Report a Dispute"
              variant="ghost"
              onPress={() => setDisputeOpen(true)}
            />
          )}
        </View>
      </ScrollView>

      <Modal
        visible={reviewOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setReviewOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Rate your exchange</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.sm }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable
                  key={star}
                  onPress={() => setRating(star)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Rate ${star} stars`}
                >
                  <Ionicons
                    name={star <= rating ? 'star' : 'star-outline'}
                    size={32}
                    color={star <= rating ? colors.warning : colors.textSecondary}
                  />
                </Pressable>
              ))}
            </View>
            <AppInput
              label="Comment (optional)"
              placeholder="How was the exchange experience?"
              multiline
              maxLength={1000}
              value={reviewComment}
              onChangeText={setReviewComment}
            />
            <View style={styles.actions}>
              <AppButton
                label="Cancel"
                variant="secondary"
                onPress={() => setReviewOpen(false)}
              />
              <AppButton
                label="Submit Review"
                loading={reviewMutation.isPending}
                onPress={() => reviewMutation.mutate()}
              />
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={disputeOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDisputeOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Report a dispute</Text>
            <Text style={styles.bodyText}>
              Flagging a dispute pauses automatic completion so this exchange can be reviewed.
            </Text>
            <AppInput
              label="Reason"
              placeholder="Briefly describe the issue"
              multiline
              value={disputeReason}
              onChangeText={setDisputeReason}
            />
            <View style={styles.actions}>
              <AppButton
                label="Cancel"
                variant="secondary"
                onPress={() => setDisputeOpen(false)}
              />
              <AppButton
                label="Submit Dispute"
                variant="danger"
                loading={disputeMutation.isPending}
                onPress={() => disputeMutation.mutate()}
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
  container: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  typePill: {
    ...typography.label,
    color: colors.secondary,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  cardLabel: {
    ...typography.label,
    fontSize: 11,
    color: colors.primaryDark,
    textTransform: 'uppercase',
  },
  cardTitle: {
    ...typography.subtitle,
    fontSize: 16,
    color: colors.secondary,
  },
  cardMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  bodyText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: 4,
  },
  actions: {
    gap: spacing.sm,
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
});
