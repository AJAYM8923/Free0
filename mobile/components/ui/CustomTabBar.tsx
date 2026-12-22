import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';

import { colors, fonts, radius } from '../../constants/theme';

interface TabRoute {
  key: string;
  name: string;
}

interface CustomTabBarProps {
  state: {
    index: number;
    routes: TabRoute[];
  };
  emitter: {
    emit: (event: {
      type: 'tabPress';
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
  };
  navigateToTab: (routeKey: string) => void;
  insets: EdgeInsets;
}

const TAB_CONFIG: Record<
  string,
  {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    activeIcon: keyof typeof Ionicons.glyphMap;
  }
> = {
  index: { label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  explore: { label: 'Explore', icon: 'search-outline', activeIcon: 'search' },
  create: { label: 'List item', icon: 'add', activeIcon: 'add' },
  chats: { label: 'Chats', icon: 'chatbubble-ellipses-outline', activeIcon: 'chatbubble-ellipses' },
  profile: { label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
};

export function CustomTabBar({ state, emitter, navigateToTab, insets }: CustomTabBarProps) {
  const activeRoute = state.routes[state.index]?.name;
  // Hide bottom bar inside the focused 2-step listing wizard (matches 08/09 reference).
  if (activeRoute === 'create') {
    return null;
  }

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const cfg = TAB_CONFIG[route.name] ?? {
          label: route.name,
          icon: 'ellipse-outline' as const,
          activeIcon: 'ellipse' as const,
        };
        const isCreate = route.name === 'create';

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        if (isCreate) {
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityLabel="List an item"
              style={styles.tabItem}
            >
              <View style={styles.fab}>
                <Ionicons name="add" size={28} color={colors.white} />
              </View>
              <Text style={styles.label}>{cfg.label}</Text>
            </Pressable>
          );
        }

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityState={{ selected: isFocused }}
            accessibilityLabel={cfg.label}
            style={styles.tabItem}
          >
            <View style={[styles.iconPill, isFocused && styles.iconPillActive]}>
              <Ionicons
                name={isFocused ? cfg.activeIcon : cfg.icon}
                size={22}
                color={isFocused ? colors.primary : colors.textSecondary}
              />
            </View>
            <Text style={[styles.label, isFocused && styles.labelActive]}>
              {cfg.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    paddingHorizontal: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    minHeight: 54,
    gap: 4,
  },
  iconPill: {
    width: 56,
    height: 32,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillActive: {
    backgroundColor: colors.mint,
  },
  fab: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    marginBottom: -2,
    elevation: 4,
    shadowColor: '#003828',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: colors.textSecondary,
  },
  labelActive: {
    fontFamily: fonts.bold,
    color: colors.primary,
  },
});
