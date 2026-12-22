import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../../../../components/ui/AppButton';
import { AppInput } from '../../../../components/ui/AppInput';
import { ErrorBanner } from '../../../../components/ui/ErrorBanner';
import { ScreenHeader } from '../../../../components/ui/ScreenHeader';
import { colors, radius, spacing, typography } from '../../../../constants/theme';
import { getApiErrorMessage } from '../../../../services/errors';
import { createExchange } from '../../../../services/exchanges';
import { fetchListingDetail, fetchMyListings } from '../../../../services/listings';

export default function SendExchangeRequestScreen() {
  const { listingId } = useLocalSearchParams<{ listingId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [selectedOfferedId, setSelectedOfferedId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: target, isLoading: targetLoading } = useQuery({
    queryKey: ['listings', 'detail', listingId],
    queryFn: () => fetchListingDetail(listingId!),
    enabled: Boolean(listingId),
  });

  const isSwap = target?.listing_type === 'SWAP';

  const { data: myData, isLoading: myLoading } = useQuery({
    queryKey: ['listings', 'my', 'AVAILABLE'],
    queryFn: () => fetchMyListings('AVAILABLE'),
    enabled: isSwap,
  });

  const swapOptions = (myData?.results ?? []).filter(
    (item) => item.listing_type === 'SWAP' && item.id !== listingId,
  );

  const mutation = useMutation({
    mutationFn: () =>
      createExchange({
        requested_item: listingId!,
        offered_item: isSwap ? selectedOfferedId : null,
        message: message.trim(),
      }),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['exchanges'] });
      router.replace(`/(app)/exchange/${created.id}`);
    },
    onError: (err) => {
      setError(getApiErrorMessage(err, 'Could not submit request.'));
    },
  });

  const handleSubmit = () => {
    if (isSwap && !selectedOfferedId) {
      setError('Select one of your available SWAP items to offer.');
      return;
    }
    setError(null);
    mutation.mutate();
  };

  if (targetLoading || !target) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader title="Send Request" />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title={isSwap ? 'Request Swap' : 'Request Giveaway'} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Requesting</Text>
            <Text style={styles.summaryTitle}>{target.title}</Text>
            <Text style={styles.summarySub}>
              From {target.owner.display_name || 'neighbor'} ·{' '}
              {[target.locality, target.city].filter(Boolean).join(', ')}
            </Text>
          </View>

          {error && <ErrorBanner message={error} />}

          {isSwap && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Choose your item to offer</Text>
              {myLoading ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : swapOptions.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>
                    You don’t have any available SWAP listings yet.
                  </Text>
                  <AppButton
                    label="List a Swap Item"
                    variant="secondary"
                    onPress={() => router.push('/(app)/(tabs)/create')}
                  />
                </View>
              ) : (
                <View style={styles.optionsList}>
                  {swapOptions.map((item) => {
                    const active = selectedOfferedId === item.id;
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => setSelectedOfferedId(item.id)}
                        style={[styles.optionCard, active && styles.optionCardActive]}
                      >
                        <View style={styles.optionCopy}>
                          <Text style={styles.optionTitle}>{item.title}</Text>
                          <Text style={styles.optionSub}>{item.category.name}</Text>
                        </View>
                        <Ionicons
                          name={active ? 'checkmark-circle' : 'ellipse-outline'}
                          size={22}
                          color={active ? colors.primaryDark : colors.textSecondary}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          )}

          <AppInput
            label="Message (optional)"
            placeholder={
              isSwap
                ? 'Suggest when/where you can meet to swap'
                : 'Share when you can collect this item'
            }
            multiline
            maxLength={1000}
            value={message}
            onChangeText={setMessage}
          />

          <AppButton
            label={isSwap ? 'Send Swap Request' : 'Send Giveaway Request'}
            onPress={handleSubmit}
            loading={mutation.isPending}
            disabled={isSwap && swapOptions.length === 0}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    padding: spacing.xl,
    gap: spacing.xl,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: 4,
  },
  summaryLabel: {
    ...typography.label,
    fontSize: 11,
    color: colors.primaryDark,
    textTransform: 'uppercase',
  },
  summaryTitle: {
    ...typography.subtitle,
    fontSize: 17,
    color: colors.secondary,
  },
  summarySub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  section: {
    gap: spacing.sm,
  },
  sectionLabel: {
    ...typography.label,
    fontSize: 13,
    color: colors.secondary,
  },
  emptyBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.md,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  optionsList: {
    gap: spacing.sm,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.md,
  },
  optionCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  optionCopy: {
    flex: 1,
    gap: 2,
  },
  optionTitle: {
    ...typography.subtitle,
    fontSize: 15,
    color: colors.textPrimary,
  },
  optionSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
