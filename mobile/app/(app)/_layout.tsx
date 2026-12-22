import { Stack } from 'expo-router';

import { colors } from '../../constants/theme';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="my-listings" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="listing/[id]" />
      <Stack.Screen name="listing/edit/[id]" />
      <Stack.Screen name="exchange/index" />
      <Stack.Screen name="exchange/[id]" />
      <Stack.Screen name="exchange/request/[listingId]" />
      <Stack.Screen name="chat/[id]" />
      <Stack.Screen name="wishlists/index" />
      <Stack.Screen name="wishlists/create" />
      <Stack.Screen name="reviews/[userId]" />
      <Stack.Screen name="blocked-users" />
      <Stack.Screen name="edit-profile" />
      <Stack.Screen name="settings" />
    </Stack>
  );
}
