import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing } from '../../constants/theme';

interface ScreenHeaderProps {
  title?: string;
  showBack?: boolean;
  icon?: 'back' | 'close';
  onBackPress?: () => void;
  rightSlot?: React.ReactNode;
}

export function ScreenHeader({
  title,
  showBack = true,
  icon = 'back',
  onBackPress,
  rightSlot,
}: ScreenHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else {
      router.back();
    }
  };

  return (
    <View style={styles.header}>
      <View style={styles.side}>
        {showBack ? (
          <Pressable
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel={icon === 'close' ? 'Close' : 'Go back'}
            style={({ pressed }) => [styles.circleBtn, pressed && styles.circleBtnPressed]}
          >
            <Ionicons
              name={icon === 'close' ? 'close' : 'arrow-back'}
              size={22}
              color={colors.textPrimary}
            />
          </Pressable>
        ) : null}
      </View>

      {title ? (
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      ) : (
        <View style={styles.spacer} />
      )}

      <View style={[styles.side, styles.right]}>{rightSlot}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.gutter,
    paddingVertical: spacing.sm,
    minHeight: 58,
  },
  side: {
    minWidth: 48,
    alignItems: 'flex-start',
  },
  right: {
    alignItems: 'flex-end',
  },
  spacer: {
    flex: 1,
  },
  circleBtn: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtnPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'center',
  },
});
