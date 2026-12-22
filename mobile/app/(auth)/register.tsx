import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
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
import { RegisterFormValues, registerSchema } from '../../features/auth/schemas';
import { registerUser } from '../../services/auth';
import { getApiErrorMessage } from '../../services/errors';
import { saveTokens } from '../../services/tokenStorage';
import { useAuthStore } from '../../store/authStore';

export default function RegisterScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      display_name: '',
      email: '',
      password: '',
      password_confirm: '',
    },
  });

  const mutation = useMutation({
    mutationFn: registerUser,
    onSuccess: async (data) => {
      await saveTokens(data.tokens);
      queryClient.setQueryData(['me'], data.user);
      setAuthenticated(true);
      router.replace('/(app)/(tabs)');
    },
    onError: (error) => {
      setFormError(getApiErrorMessage(error, 'Unable to create your account.'));
    },
  });

  const onSubmit = (values: RegisterFormValues) => {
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
            <Text style={styles.heading}>Join Free0</Text>
            <Text style={styles.subtitle}>Give your unused things a second life.</Text>
          </View>

          {formError && <ErrorBanner message={formError} />}

          <View style={styles.form}>
            <Controller
              control={control}
              name="display_name"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Display name"
                  leftIcon="person-outline"
                  placeholder="How neighbours will see you"
                  autoCapitalize="words"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.display_name?.message}
                />
              )}
            />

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
                  placeholder="At least 8 characters"
                  hint="Avoid common words and all-number passwords."
                  isPassword
                  autoCapitalize="none"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.password?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="password_confirm"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Confirm password"
                  leftIcon="lock-closed-outline"
                  placeholder="Re-enter your password"
                  isPassword
                  autoCapitalize="none"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.password_confirm?.message}
                />
              )}
            />

            <View style={{ marginTop: spacing.xs }}>
              <AppButton
                label="Create account"
                trailingArrow
                onPress={handleSubmit(onSubmit)}
                loading={mutation.isPending}
              />
            </View>
          </View>

          <View style={styles.bottomRow}>
            <Text style={styles.bottomText}>Already have an account? </Text>
            <Link href="/(auth)/login" style={styles.link}>
              Log in
            </Link>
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
    paddingBottom: spacing.xxl,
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
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingTop: spacing.sm,
  },
  bottomText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  link: {
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 24,
    color: colors.primary,
  },
});
