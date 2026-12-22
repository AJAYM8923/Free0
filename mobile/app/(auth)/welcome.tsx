import { useRouter } from 'expo-router';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../../components/ui/AppButton';
import { Free0Logo } from '../../components/ui/Free0Logo';
import { colors, fonts, spacing, typography } from '../../constants/theme';

const WELCOME_ART = require('../../assets/welcome-art.png');

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topLogo}>
          <Free0Logo />
        </View>

        <View style={styles.artWrap}>
          <Image source={WELCOME_ART} style={styles.art} resizeMode="contain" />
        </View>

        <View style={styles.copy}>
          <Text style={styles.headline}>
            Give. Get. <Text style={styles.headlineAccent}>Reuse.</Text>
          </Text>
          <Text style={styles.subtitle}>
            Swap things you no longer use or give them to a neighbour. No money needed.
          </Text>
        </View>

        <View style={styles.actions}>
          <AppButton
            label="Create account"
            trailingArrow
            onPress={() => router.push('/(auth)/register')}
          />
          <AppButton
            label="Log in"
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
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  topLogo: {
    alignItems: 'center',
    paddingTop: spacing.xs,
  },
  artWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.lg,
  },
  art: {
    width: '100%',
    height: 300,
    maxWidth: 340,
  },
  copy: {
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  headline: {
    fontFamily: fonts.bold,
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: -0.9,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  headlineAccent: {
    color: colors.primary,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 310,
  },
  actions: {
    gap: spacing.md,
  },
});
