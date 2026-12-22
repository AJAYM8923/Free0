import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '../../constants/theme';
import { getApiErrorMessage } from '../../services/errors';
import { submitReport } from '../../services/moderation';
import { ReportReason } from '../../types/api';
import { AppButton } from '../ui/AppButton';
import { AppInput } from '../ui/AppInput';
import { ErrorBanner } from '../ui/ErrorBanner';

const REASONS: { value: ReportReason; label: string }[] = [
  { value: 'PROHIBITED_ITEM', label: 'Prohibited item' },
  { value: 'SCAM_OR_FRAUD', label: 'Scam / fraud' },
  { value: 'MISLEADING_LISTING', label: 'Misleading' },
  { value: 'HARASSMENT', label: 'Harassment' },
  { value: 'SPAM', label: 'Spam / abuse' },
  { value: 'OTHER', label: 'Other' },
];

interface ReportModalProps {
  visible: boolean;
  title: string;
  reportedUserId?: string;
  reportedListingId?: string;
  onClose: () => void;
  onSubmitted: () => void;
}

export function ReportModal({
  visible,
  title,
  reportedUserId,
  reportedListingId,
  onClose,
  onSubmitted,
}: ReportModalProps) {
  const [reason, setReason] = useState<ReportReason>('PROHIBITED_ITEM');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      submitReport({
        reported_user: reportedUserId ?? null,
        reported_listing: reportedListingId ?? null,
        reason,
        description: description.trim(),
      }),
    onSuccess: () => {
      setDescription('');
      setError(null);
      onSubmitted();
      onClose();
    },
    onError: (err) => {
      setError(getApiErrorMessage(err, 'Could not submit report.'));
    },
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          {error && <ErrorBanner message={error} />}

          <View style={styles.chipWrap}>
            {REASONS.map((opt) => {
              const active = reason === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => setReason(opt.value)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <AppInput
            label="Details (optional)"
            placeholder="Share context to help moderation review"
            multiline
            maxLength={1000}
            value={description}
            onChangeText={setDescription}
          />

          <View style={styles.actions}>
            <AppButton label="Cancel" variant="secondary" onPress={onClose} />
            <AppButton
              label="Submit Report"
              variant="danger"
              loading={mutation.isPending}
              onPress={() => mutation.mutate()}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  title: {
    ...typography.title,
    color: colors.secondary,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  chipActive: {
    borderColor: colors.error,
    backgroundColor: colors.errorSoft,
  },
  chipText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  chipTextActive: {
    color: colors.error,
    fontWeight: '600',
  },
  actions: {
    gap: spacing.sm,
  },
});
