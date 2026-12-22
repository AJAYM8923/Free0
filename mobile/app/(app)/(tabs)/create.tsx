import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListingPhotoPicker } from '../../../components/listings/ListingPhotoPicker';
import { AppButton } from '../../../components/ui/AppButton';
import { AppInput } from '../../../components/ui/AppInput';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';
import { colors, radius, spacing, typography } from '../../../constants/theme';
import {
  CONDITION_OPTIONS,
  LISTING_TYPE_OPTIONS,
  ListingFormValues,
  listingSchema,
} from '../../../features/listings/schemas';
import { fetchMe } from '../../../services/auth';
import { getApiErrorMessage } from '../../../services/errors';
import { createListing, fetchCategories } from '../../../services/listings';
import { CoarseCoordinates, getApproximateLocation } from '../../../services/location';
import { PickedImageAsset } from '../../../types/api';

export default function CreateListingScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [images, setImages] = useState<PickedImageAsset[]>([]);
  const [coords, setCoords] = useState<CoarseCoordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [banner, setBanner] = useState<{ tone: 'error' | 'success'; message: string } | null>(
    null,
  );

  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const { data: me } = useQuery({
    queryKey: ['me'],
    queryFn: fetchMe,
  });

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<ListingFormValues>({
    resolver: zodResolver(listingSchema),
    defaultValues: {
      title: '',
      description: '',
      category: '',
      condition: 'GOOD',
      listing_type: 'SWAP',
      city: me?.city ?? '',
      locality: me?.locality ?? '',
    },
  });

  useEffect(() => {
    if (me?.city && !getValues('city')) {
      setValue('city', me.city);
    }
    if (me?.locality && !getValues('locality')) {
      setValue('locality', me.locality);
    }
  }, [getValues, me, setValue]);

  const mutation = useMutation({
    mutationFn: (values: ListingFormValues) =>
      createListing({
        ...values,
        latitude: coords ? coords.latitude.toFixed(6) : undefined,
        longitude: coords ? coords.longitude.toFixed(6) : undefined,
        images,
      }),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['listings'] });
      setImages([]);
      setCoords(null);
      reset({
        title: '',
        description: '',
        category: '',
        condition: 'GOOD',
        listing_type: 'SWAP',
        city: me?.city ?? '',
        locality: me?.locality ?? '',
      });
      setBanner({ tone: 'success', message: 'Listing published!' });
      router.push(`/(app)/listing/${created.id}`);
    },
    onError: (error) => {
      setBanner({ tone: 'error', message: getApiErrorMessage(error, 'Could not publish listing.') });
    },
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>List an Item</Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          {banner && <ErrorBanner tone={banner.tone} message={banner.message} />}

          <ListingPhotoPicker
            selected={images}
            onChange={setImages}
            onError={(msg) => setBanner({ tone: 'error', message: msg })}
          />

          <Controller
            control={control}
            name="listing_type"
            render={({ field: { onChange, value } }) => (
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Listing type</Text>
                <View style={styles.typeRow}>
                  {LISTING_TYPE_OPTIONS.map((option) => {
                    const active = value === option.value;
                    return (
                      <Pressable
                        key={option.value}
                        onPress={() => onChange(option.value)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={[styles.typeCard, active && styles.typeCardActive]}
                      >
                        <Text style={[styles.typeTitle, active && styles.typeTitleActive]}>
                          {option.label}
                        </Text>
                        <Text style={styles.typeHint}>{option.hint}</Text>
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
                placeholder="e.g. Acoustic guitar, Study table"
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
                placeholder="Describe condition, size, or what you'd like to swap for"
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
                {categoriesLoading ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <View style={styles.chipWrap}>
                    {categories.map((cat) => {
                      const active = value === cat.id;
                      return (
                        <Pressable
                          key={cat.id}
                          onPress={() => onChange(cat.id)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {cat.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
                {errors.category?.message && (
                  <Text style={styles.errorText}>{errors.category.message}</Text>
                )}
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
                  {CONDITION_OPTIONS.map((option) => {
                    const active = value === option.value;
                    return (
                      <Pressable
                        key={option.value}
                        onPress={() => onChange(option.value)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {option.label}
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
                placeholder="e.g. Kochi"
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
                placeholder="e.g. Kakkanad"
                hint="Exact residential addresses are never shown publicly."
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.locality?.message}
              />
            )}
          />

          <Pressable
            onPress={async () => {
              if (coords) {
                setCoords(null);
                return;
              }
              setLocating(true);
              setBanner(null);
              try {
                const next = await getApproximateLocation();
                setCoords(next);
              } catch (err) {
                setBanner({
                  tone: 'error',
                  message:
                    err instanceof Error ? err.message : 'Unable to get location.',
                });
              } finally {
                setLocating(false);
              }
            }}
            style={[styles.locationToggle, coords && styles.locationToggleActive]}
          >
            {locating ? (
              <ActivityIndicator size="small" color={colors.primaryDark} />
            ) : (
              <Ionicons
                name={coords ? 'checkmark-circle' : 'navigate-outline'}
                size={18}
                color={colors.primaryDark}
              />
            )}
            <Text style={styles.locationToggleText}>
              {coords
                ? 'Approximate area attached (tap to clear)'
                : 'Attach approximate area for nearby search (optional)'}
            </Text>
          </Pressable>

          <AppButton
            label="Publish Listing"
            onPress={handleSubmit((values) => {
              setBanner(null);
              mutation.mutate(values);
            })}
            loading={mutation.isPending}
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
  header: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerTitle: {
    ...typography.title,
    fontSize: 20,
    color: colors.secondary,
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
  typeRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  typeCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 2,
  },
  typeCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  typeTitle: {
    ...typography.subtitle,
    fontSize: 15,
    color: colors.textPrimary,
  },
  typeTitleActive: {
    color: colors.primaryDark,
  },
  typeHint: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textSecondary,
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
  errorText: {
    ...typography.caption,
    color: colors.error,
  },
  locationToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  locationToggleActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  locationToggleText: {
    ...typography.caption,
    color: colors.secondary,
    fontWeight: '500',
    flex: 1,
  },
});
