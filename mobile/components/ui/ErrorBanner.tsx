import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '../../constants/theme';

interface ErrorBannerProps {
  message: string;
  tone?: 'error' | 'success' | 'warning';
}

export function ErrorBanner({ message, tone = 'error' }: ErrorBannerProps) {
  const palette =
    tone === 'success'
      ? { bg: colors.primarySoft, fg: colors.primaryDark, icon: 'checkmark-circle-outline' as const }
      : tone === 'warning'
        ? { bg: colors.warningSoft, fg: colors.secondary, icon: 'warning-outline' as const }
        : { bg: colors.errorSoft, fg: colors.error, icon: 'alert-circle-outline' as const };

  return (
    <View
      style={[styles.container, { backgroundColor: palette.bg }]}
      accessibilityLiveRegion="polite"
    >
      <Ionicons name={palette.icon} size={18} color={palette.fg} />
      <Text style={[styles.text, { color: palette.fg }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  text: {
    ...typography.caption,
    flex: 1,
    fontWeight: '500',
  },
});
