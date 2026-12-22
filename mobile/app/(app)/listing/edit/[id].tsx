import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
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

import { ListingPhotoPicker } from '../../../../components/listings/ListingPhotoPicker';
import { AppButton } from '../../../../components/ui/AppButton';
import { AppInput } from '../../../../components/ui/AppInput';
import { ErrorBanner } from '../../../../components/ui/ErrorBanner';
import { ScreenHeader } from '../../../../components/ui/ScreenHeader';
import { colors, radius, spacing, typography } from '../../../../constants/theme';
import {
  CONDITION_OPTIONS,
  LISTING_TYPE_OPTIONS,
  ListingFormValues,
  listingSchema,
} from '../../../../features/listings/schemas';
import { getApiErrorMessage } from '../../../../services/errors';
import {
  deleteListingImage,
  fetchCategories,
  fetchListingDetail,
  updateListing,
  uploadListingImages,
} from '../../../../services/listings';
import { PickedImageAsset } from '../../../../types/api';

export default function EditListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [newImages, setNewImages] = useState<PickedImageAsset[]>([]);
  const [banner, setBanner] = useState<{ tone: 'error' | 'success'; message: string } | null>(
    null,
  );

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const { data: listing, isLoading } = useQuery({
    queryKey: ['listings', 'detail', id],
    queryFn: () => fetchListingDetail(id!),
    enabled: Boolean(id),
  });

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ListingFormValues>({
    resolver: zodResolver(listingSchema),
    defaultValues: {
      title: '',
      description: '',
      category: '',
      condition: 'GOOD',
      listing_type: 'SWAP',
      city: '',
      locality: '',
    },
  });

  useEffect(() => {
    if (listing) {
      reset({
        title: listing.title,
        description: listing.description,
        category: listing.category.id,
        condition: listing.condition,
        listing_type: listing.listing_type,
        city: listing.city,
        locality: listing.locality,
      });
    }
  }, [listing, reset]);

  const deleteImageMutation = useMutation({
    mutationFn: (imageId: string) => deleteListingImage(id!, imageId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['listings'] });
    },
    onError: (err) => {
      setBanner({ tone: 'error', message: getApiErrorMessage(err, 'Could not remove photo.') });
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (values: ListingFormValues) => {
      await updateListing(id!, values);
      if (newImages.length > 0) {
        await uploadListingImages(id!, newImages);
      }
      return fetchListingDetail(id!);
    },
    onSuccess: (updated) => {
      setNewImages([]);
      queryClient.setQueryData(['listings', 'detail', id], updated);
      void queryClient.invalidateQueries({ queryKey: ['listings'] });
      setBanner({ tone: 'success', message: 'Listing updated!' });
      setTimeout(() => router.back(), 450);
    },
    onError: (err) => {
      setBanner({ tone: 'error', message: getApiErrorMessage(err, 'Could not update listing.') });
    },
  });

  if (isLoading || !listing) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader title="Edit Listing" />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Edit Listing" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          {banner && <ErrorBanner tone={banner.tone} message={banner.message} />}

          {listing.images.length > 0 && (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Existing photos</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.strip}
              >
                {listing.images.map((img) => (
                  <View key={img.id} style={styles.thumbWrap}>
                    <Image source={{ uri: img.image_url }} style={styles.thumb} />
                    <Pressable
                      onPress={() => deleteImageMutation.mutate(img.id)}
                      accessibilityRole="button"
                      accessibilityLabel="Delete existing photo"
                      style={styles.removeBadge}
                      disabled={deleteImageMutation.isPending}
                    >
                      <Ionicons name="trash-outline" size={13} color={colors.white} />
                    </Pressable>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          <ListingPhotoPicker
            existingCount={listing.images.length}
            selected={newImages}
            onChange={setNewImages}
            onError={(msg) => setBanner({ tone: 'error', message: msg })}
          />

          <Controller
            control={control}
            name="listing_type"
            render={({ field: { onChange, value } }) => (
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Listing type</Text>
                <View style={styles.chipWrap}>
                  {LISTING_TYPE_OPTIONS.map((opt) => {
                    const active = value === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => onChange(opt.value)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          />

          <Controller
            control={control}
            name="title"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="Title"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.title?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="description"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="Description"
                multiline
                maxLength={2000}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.description?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="category"
            render={({ field: { onChange, value } }) => (
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Category</Text>
                <View style={styles.chipWrap}>
                  {categories.map((cat) => {
                    const active = value === cat.id;
                    return (
                      <Pressable
                        key={cat.id}
                        onPress={() => onChange(cat.id)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {cat.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          />

          <Controller
            control={control}
            name="condition"
            render={({ field: { onChange, value } }) => (
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Condition</Text>
                <View style={styles.chipWrap}>
                  {CONDITION_OPTIONS.map((opt) => {
                    const active = value === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => onChange(opt.value)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          />

          <Controller
            control={control}
            name="city"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="City"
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
                label="Locality (optional)"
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
              saveMutation.mutate(values);
            })}
            loading={saveMutation.isPending}
          />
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    padding: spacing.xl,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  fieldGroup: {
    gap: spacing.xs + 2,
  },
  label: {
    ...typography.label,
    fontSize: 13,
    color: colors.secondary,
  },
  strip: {
    gap: spacing.sm,
  },
  thumbWrap: {
    width: 88,
    height: 88,
    borderRadius: radius.md,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: colors.surfaceMuted,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  removeBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(220, 38, 38, 0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  chipText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  chipTextActive: {
    color: colors.primaryDark,
    fontWeight: '600',
  },
});
