import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../../components/ui/AppButton';
import { AppInput } from '../../components/ui/AppInput';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { Free0Logo } from '../../components/ui/Free0Logo';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { colors, fonts, spacing, typography } from '../../constants/theme';
import { LoginFormValues, loginSchema } from '../../features/auth/schemas';
import { loginUser } from '../../services/auth';
import { getApiErrorMessage } from '../../services/errors';
import { saveTokens } from '../../services/tokenStorage';
import { useAuthStore } from '../../store/authStore';

const WELCOME_ART = require('../../assets/welcome-art.png');

export default function LoginScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const mutation = useMutation({
    mutationFn: loginUser,
    onSuccess: async (data) => {
      await saveTokens(data.tokens);
      queryClient.setQueryData(['me'], data.user);
      setAuthenticated(true);
      router.replace('/(app)/(tabs)');
    },
    onError: (error) => {
      setFormError(getApiErrorMessage(error, 'Unable to log in. Check your credentials.'));
    },
  });

  const onSubmit = (values: LoginFormValues) => {
    setFormError(null);
    mutation.mutate(values);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader rightSlot={<Free0Logo size="sm" />} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.intro}>
            <Text style={styles.heading}>Welcome back</Text>
            <Text style={styles.subtitle}>
              Log in to see what’s new in your neighbourhood.
            </Text>
          </View>

          {formError && <ErrorBanner message={formError} />}

          <View style={styles.form}>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Email"
                  leftIcon="mail-outline"
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.email?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Password"
                  leftIcon="lock-closed-outline"
                  placeholder="Enter your password"
                  isPassword
                  autoCapitalize="none"
                  autoComplete="password"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.password?.message}
                />
              )}
            />

            <View style={styles.forgotRow}>
              <Link href="/(auth)/forgot-password" style={styles.link}>
                Forgot password?
              </Link>
            </View>

            <AppButton
              label="Log in"
              trailingArrow
              onPress={handleSubmit(onSubmit)}
              loading={mutation.isPending}
            />
          </View>

          <View style={styles.bottomRow}>
            <Text style={styles.bottomText}>New to Free0? </Text>
            <Link href="/(auth)/register" style={styles.link}>
              Create account
            </Link>
          </View>

          <View style={styles.artWrap}>
            <Image source={WELCOME_ART} style={styles.art} resizeMode="contain" />
          </View>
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
  container: {
    flexGrow: 1,
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.xl,
  },
  intro: {
    gap: spacing.xs,
  },
  heading: {
    ...typography.display,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  form: {
    gap: spacing.lg,
  },
  forgotRow: {
    alignItems: 'flex-end',
    marginTop: -spacing.xs,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  bottomText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  link: {
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.primary,
  },
  artWrap: {
    alignItems: 'center',
    marginTop: 'auto',
    paddingTop: spacing.md,
  },
  art: {
    width: 220,
    height: 190,
  },
});
