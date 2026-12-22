import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../../components/ui/AppButton';
import { AppInput } from '../../components/ui/AppInput';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { colors, fonts, radius, spacing } from '../../constants/theme';
import { EditProfileFormValues, editProfileSchema } from '../../features/auth/schemas';
import { deleteAvatar, fetchMe, updateMe, uploadAvatar } from '../../services/auth';
import { getApiErrorMessage } from '../../services/errors';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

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

  const avatarUploadMutation = useMutation({
    mutationFn: uploadAvatar,
    onSuccess: (updated) => {
      queryClient.setQueryData(['me'], updated);
      setBanner({ tone: 'success', message: 'Profile photo updated.' });
    },
    onError: (error) => {
      setBanner({ tone: 'error', message: getApiErrorMessage(error) });
    },
  });

  const avatarDeleteMutation = useMutation({
    mutationFn: deleteAvatar,
    onSuccess: (updated) => {
      queryClient.setQueryData(['me'], updated);
      setBanner({ tone: 'success', message: 'Profile photo removed.' });
    },
    onError: (error) => {
      setBanner({ tone: 'error', message: getApiErrorMessage(error) });
    },
  });

  const avatarBusy = avatarUploadMutation.isPending || avatarDeleteMutation.isPending;

  async function pickAndUploadAvatar() {
    if (avatarBusy) return;
    setBanner(null);

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setBanner({
        tone: 'error',
        message: 'Photo permission is required to choose a profile picture.',
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]) {
      return;
    }

    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_AVATAR_BYTES) {
      setBanner({
        tone: 'error',
        message: 'Please choose an image smaller than 5 MB.',
      });
      return;
    }

    const mimeType = asset.mimeType || 'image/jpeg';
    const ext = mimeType.includes('png')
      ? 'png'
      : mimeType.includes('webp')
        ? 'webp'
        : 'jpg';

    avatarUploadMutation.mutate({
      uri: asset.uri,
      fileName: asset.fileName || `avatar.${ext}`,
      mimeType,
    });
  }

  const initials = (me?.display_name || 'F')
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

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

          <View style={styles.avatarRow}>
            {me?.avatar_url ? (
              <Image source={{ uri: me.avatar_url }} style={styles.avatarImg} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarInitials}>{initials}</Text>
              </View>
            )}
            <View style={styles.avatarActions}>
              <Text style={styles.avatarTitle}>Profile Photo</Text>
              <Text style={styles.avatarHint}>JPG, PNG, or WEBP up to 5 MB</Text>
              <View style={styles.avatarBtns}>
                <Pressable
                  onPress={() => void pickAndUploadAvatar()}
                  disabled={avatarBusy}
                  style={styles.avatarPrimaryBtn}
                >
                  {avatarUploadMutation.isPending ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Text style={styles.avatarPrimaryText}>
                      {me?.avatar_url ? 'Change Photo' : 'Upload Photo'}
                    </Text>
                  )}
                </Pressable>
                {Boolean(me?.avatar_url) && (
                  <Pressable
                    onPress={() => {
                      if (!avatarBusy) {
                        setBanner(null);
                        avatarDeleteMutation.mutate();
                      }
                    }}
                    disabled={avatarBusy}
                    style={styles.avatarRemoveBtn}
                  >
                    {avatarDeleteMutation.isPending ? (
                      <ActivityIndicator size="small" color={colors.error} />
                    ) : (
                      <Text style={styles.avatarRemoveText}>Remove</Text>
                    )}
                  </Pressable>
                )}
              </View>
            </View>
          </View>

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
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatarImg: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.mint,
  },
  avatarFallback: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontFamily: fonts.bold,
    fontSize: 24,
    color: colors.primary,
  },
  avatarActions: {
    flex: 1,
    gap: 4,
  },
  avatarTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  avatarHint: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  avatarBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  avatarPrimaryBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
  },
  avatarPrimaryText: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.primary,
  },
  avatarRemoveBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.errorSoft,
  },
  avatarRemoveText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.error,
  },
  form: {
    gap: spacing.lg,
  },
});
