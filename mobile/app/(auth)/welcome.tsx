import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../../components/ui/AppButton';
import { colors, radius, spacing, typography } from '../../constants/theme';

const HIGHLIGHTS = ['Swap', 'Give Away', 'Local Reuse'] as const;

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <View style={styles.brandMark} accessibilityLabel="Free0 logo">
            <Text style={styles.brandMarkText}>F0</Text>
          </View>

          <Text style={styles.title}>Free0</Text>
          <Text style={styles.tagline}>Give. Get. Reuse.</Text>

          <Text style={styles.description}>
            Swap items you no longer use or give them away to neighbors nearby.
            No money involved — just practical community reuse.
          </Text>

          <View style={styles.pillRow}>
            {HIGHLIGHTS.map((label) => (
              <View key={label} style={styles.pill}>
                <Text style={styles.pillText}>{label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.actions}>
          <AppButton
            label="Create Account"
            onPress={() => router.push('/(auth)/register')}
          />
          <AppButton
            label="Log In"
            variant="secondary"
            onPress={() => router.push('/(auth)/login')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl * 2,
    paddingBottom: spacing.xl,
  },
  hero: {
    alignItems: 'center',
  },
  brandMark: {
    width: 72,
    height: 72,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  brandMarkText: {
    color: colors.white,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  title: {
    ...typography.display,
    color: colors.secondary,
  },
  tagline: {
    ...typography.subtitle,
    color: colors.primary,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  description: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  pill: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  pillText: {
    ...typography.label,
    color: colors.secondary,
  },
  actions: {
    gap: spacing.md,
    marginTop: spacing.xxl,
  },
});
