import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '../../constants/theme';
import { PickedImageAsset } from '../../types/api';

const MAX_PHOTOS = 6;

interface ListingPhotoPickerProps {
  existingCount?: number;
  selected: PickedImageAsset[];
  onChange: (next: PickedImageAsset[]) => void;
  onError?: (message: string) => void;
}

export function ListingPhotoPicker({
  existingCount = 0,
  selected,
  onChange,
  onError,
}: ListingPhotoPickerProps) {
  const remaining = Math.max(0, MAX_PHOTOS - existingCount - selected.length);

  const pickImages = async () => {
    if (remaining <= 0) {
      onError?.(`You can add up to ${MAX_PHOTOS} photos per listing.`);
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      onError?.('Photo library permission is required to upload item pictures.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.85,
    });

    if (result.canceled || !result.assets.length) {
      return;
    }

    const mapped: PickedImageAsset[] = result.assets.slice(0, remaining).map((asset, idx) => {
      const mimeType = asset.mimeType || 'image/jpeg';
      const fallbackExt =
        mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
      const rawName = asset.fileName || `photo_${Date.now()}_${idx}.${fallbackExt}`;
      return {
        uri: asset.uri,
        fileName: rawName,
        mimeType,
      };
    });

    onChange([...selected, ...mapped]);
  };

  const removeAt = (index: number) => {
    onChange(selected.filter((_, i) => i !== index));
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Photos</Text>
        <Text style={styles.count}>
          {existingCount + selected.length}/{MAX_PHOTOS}
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
        {remaining > 0 && (
          <Pressable
            onPress={() => void pickImages()}
            accessibilityRole="button"
            accessibilityLabel="Add listing photos"
            style={({ pressed }) => [styles.addTile, pressed && styles.addTilePressed]}
          >
            <Ionicons name="camera-outline" size={24} color={colors.primaryDark} />
            <Text style={styles.addText}>Add Photo</Text>
          </Pressable>
        )}

        {selected.map((asset, idx) => (
          <View key={`${asset.uri}-${idx}`} style={styles.thumbWrap}>
            <Image source={{ uri: asset.uri }} style={styles.thumb} />
            <Pressable
              onPress={() => removeAt(idx)}
              accessibilityRole="button"
              accessibilityLabel={`Remove photo ${idx + 1}`}
              style={styles.removeBadge}
              hitSlop={6}
            >
              <Ionicons name="close" size={14} color={colors.white} />
            </Pressable>
          </View>
        ))}
      </ScrollView>
      <Text style={styles.hint}>JPG, PNG, or WEBP · Up to 5 MB each</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs + 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    ...typography.label,
    fontSize: 13,
    color: colors.secondary,
  },
  count: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  strip: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  addTile: {
    width: 88,
    height: 88,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addTilePressed: {
    opacity: 0.85,
  },
  addText: {
    ...typography.label,
    fontSize: 11,
    color: colors.primaryDark,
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
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(17, 24, 39, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textSecondary,
  },
});
