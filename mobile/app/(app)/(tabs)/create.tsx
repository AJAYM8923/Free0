import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../../../components/ui/AppButton';
import { AppInput } from '../../../components/ui/AppInput';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { colors, fonts, radius, spacing, typography } from '../../../constants/theme';
import { CONDITION_OPTIONS, formatCondition } from '../../../features/listings/schemas';
import { fetchMe } from '../../../services/auth';
import { getApiErrorMessage } from '../../../services/errors';
import { createListing, fetchCategories } from '../../../services/listings';
import { CoarseCoordinates, getApproximateLocation } from '../../../services/location';
import { ItemCondition, ListingType, PickedImageAsset } from '../../../types/api';

const MAX_PHOTOS = 6;

export default function CreateListingScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const submittingRef = useRef(false);

  const [step, setStep] = useState<1 | 2>(1);
  const [images, setImages] = useState<PickedImageAsset[]>([]);
  const [listingType, setListingType] = useState<ListingType>('SWAP');
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [condition, setCondition] = useState<ItemCondition>('GOOD');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('');
  const [locality, setLocality] = useState('');
  const [coords, setCoords] = useState<CoarseCoordinates | null>(null);
  const [locating, setLocating] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [catPickerOpen, setCatPickerOpen] = useState(false);
  const [condPickerOpen, setCondPickerOpen] = useState(false);
  const [areaPickerOpen, setAreaPickerOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });
  const { data: me } = useQuery({ queryKey: ['me'], queryFn: fetchMe });

  useEffect(() => {
    if (me?.city && !city) setCity(me.city);
    if (me?.locality && !locality) setLocality(me.locality);
  }, [city, locality, me]);

  const hasDraft = Boolean(
    images.length > 0 || title.trim() || description.trim() || categoryId,
  );

  const resetDraft = () => {
    setStep(1);
    setImages([]);
    setListingType('SWAP');
    setTitle('');
    setCategoryId('');
    setCondition('GOOD');
    setDescription('');
    setCoords(null);
    setError(null);
  };

  const mutation = useMutation({
    mutationFn: () =>
      createListing({
        category: categoryId,
        title: title.trim(),
        description: description.trim(),
        condition,
        listing_type: listingType,
        city: city.trim(),
        locality: locality.trim(),
        latitude: coords ? coords.latitude.toFixed(6) : undefined,
        longitude: coords ? coords.longitude.toFixed(6) : undefined,
        images,
      }),
    onSuccess: (created) => {
      submittingRef.current = false;
      void queryClient.invalidateQueries({ queryKey: ['listings'] });
      resetDraft();
      router.push(`/(app)/listing/${created.id}`);
    },
    onError: (err) => {
      submittingRef.current = false;
      setError(getApiErrorMessage(err, 'Could not publish listing. Please try again.'));
    },
  });

  const pickImages = async () => {
    const remaining = MAX_PHOTOS - images.length;
    if (remaining <= 0) {
      setError(`You can upload up to ${MAX_PHOTOS} photos.`);
      return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError('Photo library permission is required to add pictures.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.85,
    });
    if (result.canceled || !result.assets.length) return;
    const mapped: PickedImageAsset[] = result.assets.slice(0, remaining).map((asset, idx) => {
      const mimeType = asset.mimeType || 'image/jpeg';
      const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
      return {
        uri: asset.uri,
        fileName: asset.fileName || `photo_${Date.now()}_${idx}.${ext}`,
        mimeType,
      };
    });
    setError(null);
    setImages((prev) => [...prev, ...mapped]);
  };

  const handleClose = () => {
    if (hasDraft) {
      setDiscardOpen(true);
    } else {
      router.replace('/(app)/(tabs)');
    }
  };

  const handleContinue = () => {
    if (title.trim().length < 3) {
      setError('Enter a title of at least 3 characters.');
      return;
    }
    setError(null);
    setStep(2);
  };

  const handlePublish = () => {
    if (submittingRef.current || mutation.isPending) return;
    if (!categoryId) {
      setError('Select a category.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Add a description of at least 10 characters.');
      return;
    }
    if (!city.trim()) {
      setError('Select a pickup area.');
      return;
    }
    setError(null);
    submittingRef.current = true;
    mutation.mutate();
  };

  const selectedCategoryName =
    categories.find((c) => c.id === categoryId)?.name ?? 'Select category';
  const pickupLabel = [locality.trim(), city.trim()].filter(Boolean).join(', ') || 'Select area';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader
        title="List an item"
        icon={step === 1 ? 'close' : 'back'}
        onBackPress={step === 1 ? handleClose : () => setStep(1)}
        rightSlot={<Text style={styles.stepLabel}>{step} / 2</Text>}
      />

      <View style={styles.progressTrack}>
        <View style={[styles.progressSeg, styles.progressActive]} />
        <View style={[styles.progressSeg, step === 2 && styles.progressActive]} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 1 ? (
            <>
              <Text style={styles.heading}>What are you sharing?</Text>

              {error && <ErrorBanner message={error} />}

              <View style={styles.fieldBlock}>
                <View style={styles.rowBetween}>
                  <Text style={styles.label}>Photos</Text>
                  <Text style={styles.metaText}>
                    {images.length} of {MAX_PHOTOS}
                  </Text>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.photoRow}
                >
                  {images.map((img, idx) => (
                    <View key={`${img.uri}-${idx}`} style={styles.photoTile}>
                      <Image source={{ uri: img.uri }} style={styles.photoImg} />
                      {idx === 0 && (
                        <View style={styles.coverBadge}>
                          <Text style={styles.coverBadgeText}>Cover</Text>
                        </View>
                      )}
                      <Pressable
                        onPress={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        style={styles.removeBtn}
                        hitSlop={6}
                      >
                        <Ionicons name="close" size={14} color={colors.white} />
                      </Pressable>
                    </View>
                  ))}

                  {images.length < MAX_PHOTOS && (
                    <Pressable
                      onPress={() => void pickImages()}
                      style={styles.addPhotoTile}
                      accessibilityRole="button"
                      accessibilityLabel="Add photo"
                    >
                      <Ionicons name="camera-outline" size={28} color={colors.primary} />
                      <Text style={styles.addPhotoText}>Add photo</Text>
                    </Pressable>
                  )}
                </ScrollView>
                <Text style={styles.helperText}>JPG, PNG or WebP · Up to 5 MB each</Text>
              </View>

              <View style={styles.fieldBlock}>
                <Text style={styles.label}>Listing type</Text>
                <View style={styles.typeGrid}>
                  <Pressable
                    onPress={() => setListingType('SWAP')}
                    style={[
                      styles.typeCard,
                      listingType === 'SWAP' && styles.typeCardActive,
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <Ionicons name="swap-horizontal" size={22} color={colors.primary} />
                      {listingType === 'SWAP' && (
                        <Ionicons name="checkmark" size={20} color={colors.primary} />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.typeTitle,
                        listingType === 'SWAP' && { color: colors.primary },
                      ]}
                    >
                      Swap
                    </Text>
                    <Text style={styles.typeSub}>Trade for an item</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setListingType('GIVEAWAY')}
                    style={[
                      styles.typeCard,
                      listingType === 'GIVEAWAY' && styles.typeCardActive,
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <Ionicons name="gift-outline" size={22} color={colors.textPrimary} />
                      {listingType === 'GIVEAWAY' && (
                        <Ionicons name="checkmark" size={20} color={colors.primary} />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.typeTitle,
                        listingType === 'GIVEAWAY' && { color: colors.primary },
                      ]}
                    >
                      Give away
                    </Text>
                    <Text style={styles.typeSub}>Offer it for free</Text>
                  </Pressable>
                </View>
              </View>

              <AppInput
                label="Item title"
                placeholder="City bicycle"
                value={title}
                onChangeText={setTitle}
                maxLength={120}
              />

              <View style={{ marginTop: spacing.md }}>
                <AppButton label="Continue" trailingArrow onPress={handleContinue} />
              </View>
            </>
          ) : (
            <>
              <Text style={styles.heading}>A few more details</Text>

              {error && <ErrorBanner message={error} />}

              <View style={styles.fieldBlock}>
                <Text style={styles.label}>Category</Text>
                <Pressable
                  onPress={() => setCatPickerOpen(true)}
                  style={styles.selectField}
                >
                  <Ionicons name="grid-outline" size={20} color={colors.textSecondary} />
                  <Text
                    style={[
                      styles.selectText,
                      !categoryId && { color: colors.textSecondary },
                    ]}
                  >
                    {selectedCategoryName}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </Pressable>
              </View>

              <View style={styles.fieldBlock}>
                <Text style={styles.label}>Condition</Text>
                <Pressable
                  onPress={() => setCondPickerOpen(true)}
                  style={styles.selectField}
                >
                  <Ionicons name="star-outline" size={20} color={colors.textSecondary} />
                  <Text style={styles.selectText}>{formatCondition(condition)}</Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </Pressable>
              </View>

              <AppInput
                label="Description"
                placeholder="Describe condition, size, or what you'd like to swap for."
                multiline
                maxLength={2000}
                value={description}
                onChangeText={setDescription}
              />

              <View style={styles.fieldBlock}>
                <Text style={styles.label}>Pickup area</Text>
                <Pressable
                  onPress={() => setAreaPickerOpen(true)}
                  style={styles.selectField}
                >
                  <Ionicons name="location-outline" size={20} color={colors.textSecondary} />
                  <Text
                    style={[
                      styles.selectText,
                      !city.trim() && { color: colors.textSecondary },
                    ]}
                  >
                    {pickupLabel}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </Pressable>
                <Text style={styles.helperText}>
                  Only your approximate area is shown publicly.
                </Text>
              </View>

              <View style={{ marginTop: spacing.md }}>
                <AppButton
                  label="Publish listing"
                  loading={mutation.isPending}
                  onPress={handlePublish}
                />
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={catPickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCatPickerOpen(false)}
      >
        <View style={styles.sheetBackdrop}>
          <View style={[styles.sheet, { maxHeight: '75%' }]}>
            <View style={styles.rowBetween}>
              <Text style={styles.sheetTitle}>Select category</Text>
              <Pressable onPress={() => setCatPickerOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ gap: spacing.xs }}>
              {categories.map((cat) => (
                <Pressable
                  key={cat.id}
                  onPress={() => {
                    setCategoryId(cat.id);
                    setCatPickerOpen(false);
                  }}
                  style={styles.optionRow}
                >
                  <Text style={styles.optionText}>{cat.name}</Text>
                  {categoryId === cat.id && (
                    <Ionicons name="checkmark" size={20} color={colors.primary} />
                  )}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={condPickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCondPickerOpen(false)}
      >
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheet}>
            <View style={styles.rowBetween}>
              <Text style={styles.sheetTitle}>Select condition</Text>
              <Pressable onPress={() => setCondPickerOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>
            {CONDITION_OPTIONS.map((opt) => (
              <Pressable
                key={opt.value}
                onPress={() => {
                  setCondition(opt.value);
                  setCondPickerOpen(false);
                }}
                style={styles.optionRow}
              >
                <Text style={styles.optionText}>{opt.label}</Text>
                {condition === opt.value && (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      <Modal
        visible={areaPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setAreaPickerOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sheetTitle}>Pickup area</Text>
            <AppInput label="City" placeholder="Kochi" value={city} onChangeText={setCity} />
            <AppInput
              label="Locality (optional)"
              placeholder="Kakkanad"
              value={locality}
              onChangeText={setLocality}
            />
            <Pressable
              onPress={async () => {
                setLocating(true);
                try {
                  setCoords(await getApproximateLocation());
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : 'Unable to get location.',
                  );
                } finally {
                  setLocating(false);
                }
              }}
              style={styles.gpsBtn}
            >
              {locating ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Ionicons
                  name={coords ? 'checkmark-circle' : 'navigate-outline'}
                  size={18}
                  color={colors.primary}
                />
              )}
              <Text style={styles.gpsText}>
                {coords
                  ? 'Approximate GPS attached'
                  : 'Use approximate GPS for nearby search'}
              </Text>
            </Pressable>
            <AppButton label="Done" onPress={() => setAreaPickerOpen(false)} />
          </View>
        </View>
      </Modal>

      <Modal
        visible={discardOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDiscardOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sheetTitle}>Discard draft?</Text>
            <Text style={styles.metaText}>
              Your selected photos and entered details will be cleared.
            </Text>
            <AppButton label="Keep editing" onPress={() => setDiscardOpen(false)} />
            <AppButton
              label="Discard draft"
              variant="danger"
              onPress={() => {
                setDiscardOpen(false);
                resetDraft();
                router.replace('/(app)/(tabs)');
              }}
            />
          </View>
        </View>
      </Modal>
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
  stepLabel: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  progressTrack: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.gutter,
    marginBottom: spacing.sm,
  },
  progressSeg: {
    flex: 1,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
  progressActive: {
    backgroundColor: colors.primary,
  },
  container: {
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.xl,
  },
  heading: {
    ...typography.display,
    color: colors.textPrimary,
  },
  fieldBlock: {
    gap: spacing.sm,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  metaText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  helperText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  photoRow: {
    gap: spacing.md,
  },
  photoTile: {
    width: 154,
    height: 154,
    borderRadius: radius.lg,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: colors.surfaceMuted,
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  coverBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  coverBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.textPrimary,
  },
  removeBtn: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(21, 46, 39, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoTile: {
    width: 154,
    height: 154,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  addPhotoText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.primary,
  },
  typeGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  typeCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
    minHeight: 112,
  },
  typeCardActive: {
    backgroundColor: colors.mint,
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  typeTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  typeSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  selectField: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
  },
  selectText: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(21, 46, 39, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.gutter,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  sheetTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  optionText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(21, 46, 39, 0.45)',
    justifyContent: 'center',
    padding: spacing.gutter,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.mint,
  },
  gpsText: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.primary,
    flex: 1,
  },
});
