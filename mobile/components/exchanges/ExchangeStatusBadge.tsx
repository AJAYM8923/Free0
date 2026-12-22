import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '../../constants/theme';
import { ExchangeStatus } from '../../types/api';

const STATUS_META: Record<ExchangeStatus, { label: string; bg: string; fg: string }> = {
  PENDING: { label: 'Pending', bg: colors.warningSoft, fg: colors.secondary },
  ACCEPTED: { label: 'Accepted', bg: colors.primarySoft, fg: colors.primaryDark },
  AWAITING_CONFIRMATION: {
    label: 'Confirming',
    bg: colors.warningSoft,
    fg: colors.secondary,
  },
  COMPLETED: { label: 'Completed', bg: colors.primary, fg: colors.white },
  REJECTED: { label: 'Rejected', bg: colors.surfaceMuted, fg: colors.textSecondary },
  CANCELLED: { label: 'Cancelled', bg: colors.surfaceMuted, fg: colors.textSecondary },
  DISPUTED: { label: 'Disputed', bg: colors.errorSoft, fg: colors.error },
};

export function ExchangeStatusBadge({ status }: { status: ExchangeStatus }) {
  const meta = STATUS_META[status];
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }]}>
      <Text style={[styles.text, { color: meta.fg }]}>{meta.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  text: {
    ...typography.label,
    fontSize: 11,
  },
});
