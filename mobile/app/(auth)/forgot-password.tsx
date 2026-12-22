import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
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
import { colors, spacing, typography } from '../../constants/theme';
import {
  ForgotPasswordFormValues,
  forgotPasswordSchema,
  ResetConfirmFormValues,
  resetConfirmSchema,
} from '../../features/auth/schemas';
import { confirmPasswordReset, requestPasswordReset } from '../../services/auth';
import { getApiErrorMessage } from '../../services/errors';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [step, setStep] = useState<'request' | 'confirm'>('request');
  const [banner, setBanner] = useState<{ tone: 'error' | 'success'; message: string } | null>(
    null,
  );

  const requestForm = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const confirmForm = useForm<ResetConfirmFormValues>({
    resolver: zodResolver(resetConfirmSchema),
    defaultValues: {
      uid: '',
      token: '',
      new_password: '',
      new_password_confirm: '',
    },
  });

  const requestMutation = useMutation({
    mutationFn: (values: ForgotPasswordFormValues) => requestPasswordReset(values.email),
    onSuccess: (data) => {
      setBanner({ tone: 'success', message: data.detail });
      setStep('confirm');
    },
    onError: (error) => {
      setBanner({ tone: 'error', message: getApiErrorMessage(error) });
    },
  });

  const confirmMutation = useMutation({
    mutationFn: confirmPasswordReset,
    onSuccess: () => {
      setBanner({
        tone: 'success',
        message: 'Password reset! You can now log in with your new password.',
      });
      setTimeout(() => router.replace('/(auth)/login'), 900);
    },
    onError: (error) => {
      setBanner({ tone: 'error', message: getApiErrorMessage(error) });
    },
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader rightSlot={<Free0Logo size="sm" />} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.intro}>
            <Text style={styles.heading}>
              {step === 'request' ? 'Reset password' : 'Enter reset code'}
            </Text>
            <Text style={styles.subtitle}>
              {step === 'request'
                ? 'Enter your email and we will send reset instructions if an account exists.'
                : 'Paste the UID and Token from your reset email to set a new password.'}
            </Text>
          </View>

          {banner && <ErrorBanner tone={banner.tone} message={banner.message} />}

          {step === 'request' ? (
            <View style={styles.form}>
              <Controller
                control={requestForm.control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <AppInput
                    label="Email"
                    leftIcon="mail-outline"
                    placeholder="you@example.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={requestForm.formState.errors.email?.message}
                  />
                )}
              />

              <AppButton
                label="Send reset instructions"
                trailingArrow
                onPress={requestForm.handleSubmit((values) => {
                  setBanner(null);
                  requestMutation.mutate(values);
                })}
                loading={requestMutation.isPending}
              />

              <AppButton
                label="I already have a reset code"
                variant="ghost"
                onPress={() => {
                  setBanner(null);
                  setStep('confirm');
                }}
              />
            </View>
          ) : (
            <View style={styles.form}>
              <Controller
                control={confirmForm.control}
                name="uid"
                render={({ field: { onChange, onBlur, value } }) => (
                  <AppInput
                    label="UID"
                    leftIcon="key-outline"
                    placeholder="Paste UID"
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={confirmForm.formState.errors.uid?.message}
                  />
                )}
              />

              <Controller
                control={confirmForm.control}
                name="token"
                render={({ field: { onChange, onBlur, value } }) => (
                  <AppInput
                    label="Token"
                    leftIcon="shield-checkmark-outline"
                    placeholder="Paste Token"
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={confirmForm.formState.errors.token?.message}
                  />
                )}
              />

              <Controller
                control={confirmForm.control}
                name="new_password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <AppInput
                    label="New password"
                    leftIcon="lock-closed-outline"
                    placeholder="At least 8 characters"
                    isPassword
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={confirmForm.formState.errors.new_password?.message}
                  />
                )}
              />

              <Controller
                control={confirmForm.control}
                name="new_password_confirm"
                render={({ field: { onChange, onBlur, value } }) => (
                  <AppInput
                    label="Confirm new password"
                    leftIcon="lock-closed-outline"
                    placeholder="Re-enter your new password"
                    isPassword
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={confirmForm.formState.errors.new_password_confirm?.message}
                  />
                )}
              />

              <AppButton
                label="Set new password"
                onPress={confirmForm.handleSubmit((values) => {
                  setBanner(null);
                  confirmMutation.mutate(values);
                })}
                loading={confirmMutation.isPending}
              />

              <AppButton
                label="Request a new email"
                variant="ghost"
                onPress={() => {
                  setBanner(null);
                  setStep('request');
                }}
              />
            </View>
          )}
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
});
