import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../../constants/theme';

interface Free0LogoProps {
  size?: 'sm' | 'md';
}

export function Free0Logo({ size = 'md' }: Free0LogoProps) {
  const iconBox = size === 'sm' ? 32 : 36;
  const fontSize = size === 'sm' ? 21 : 24;

  return (
    <View style={styles.row} accessibilityLabel="Free0">
      <View
        style={[
          styles.mark,
          {
            width: iconBox,
            height: iconBox,
            borderRadius: Math.round(iconBox * 0.36),
          },
        ]}
      >
        <Ionicons
          name="swap-horizontal"
          size={size === 'sm' ? 18 : 20}
          color={colors.swap}
          style={{ transform: [{ rotate: '-20deg' }] }}
        />
      </View>
      <Text style={[styles.wordmark, { fontSize }]}>Free0</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mark: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-6deg' }],
  },
  wordmark: {
    fontFamily: fonts.bold,
    color: colors.primary,
    letterSpacing: -0.6,
  },
});
