import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../../components/ui/AppButton';
import { AppInput } from '../../components/ui/AppInput';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { colors, spacing } from '../../constants/theme';
import { EditProfileFormValues, editProfileSchema } from '../../features/auth/schemas';
import { fetchMe, updateMe } from '../../services/auth';
import { getApiErrorMessage } from '../../services/errors';

export default function EditProfileScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [banner, setBanner] = useState<{ tone: 'error' | 'success'; message: string } | null>(
    null,
  );

  const { data: me } = useQuery({
    queryKey: ['me'],
    queryFn: fetchMe,
  });

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditProfileFormValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      display_name: me?.display_name ?? '',
      bio: me?.bio ?? '',
      city: me?.city ?? '',
      locality: me?.locality ?? '',
    },
  });

  useEffect(() => {
    if (me) {
      reset({
        display_name: me.display_name,
        bio: me.bio,
        city: me.city,
        locality: me.locality,
      });
    }
  }, [me, reset]);

  const mutation = useMutation({
    mutationFn: updateMe,
    onSuccess: (updated) => {
      queryClient.setQueryData(['me'], updated);
      setBanner({ tone: 'success', message: 'Profile saved.' });
      setTimeout(() => router.back(), 450);
    },
    onError: (error) => {
      setBanner({ tone: 'error', message: getApiErrorMessage(error) });
    },
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Edit Profile" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          {banner && <ErrorBanner tone={banner.tone} message={banner.message} />}

          <View style={styles.form}>
            <Controller
              control={control}
              name="display_name"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Display name"
                  placeholder="Your public name"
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
              name="bio"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Bio"
                  placeholder="Tell neighbors what you like to share or reuse"
                  multiline
                  maxLength={500}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.bio?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="city"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="City"
                  placeholder="e.g. Kochi, Thiruvananthapuram"
                  hint="Only your approximate city and locality are shown publicly."
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.city?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="locality"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Locality"
                  placeholder="e.g. Kakkanad, Pattom"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.locality?.message}
                />
              )}
            />

            <AppButton
              label="Save Changes"
              onPress={handleSubmit((values) => {
                setBanner(null);
                mutation.mutate(values);
              })}
              loading={mutation.isPending}
            />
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
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    gap: spacing.xl,
  },
  form: {
    gap: spacing.lg,
  },
});
