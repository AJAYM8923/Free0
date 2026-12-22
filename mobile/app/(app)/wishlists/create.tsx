import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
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

import { AppButton } from '../../../components/ui/AppButton';
import { AppInput } from '../../../components/ui/AppInput';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { colors, radius, spacing, typography } from '../../../constants/theme';
import { createWishList } from '../../../services/community';
import { getApiErrorMessage } from '../../../services/errors';
import { fetchCategories } from '../../../services/listings';

export default function CreateWishListScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const mutation = useMutation({
    mutationFn: () =>
      createWishList({
        category: categoryId,
        title: title.trim(),
        description: description.trim(),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['wishlists'] });
      router.back();
    },
    onError: (err) => {
      setError(getApiErrorMessage(err, 'Could not post your wish.'));
    },
  });

  const submit = () => {
    if (title.trim().length < 3) {
      setError('Enter a title of at least 3 characters.');
      return;
    }
    if (!categoryId) {
      setError('Select a category.');
      return;
    }
    setError(null);
    mutation.mutate();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Post a Wish" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {error && <ErrorBanner message={error} />}

          <AppInput
            label="What are you looking for?"
            placeholder="e.g. Kids bicycle, Study lamp, Novels"
            value={title}
            onChangeText={setTitle}
            maxLength={120}
          />

          <View style={styles.group}>
            <Text style={styles.label}>Category</Text>
            {isLoading ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <View style={styles.chipWrap}>
                {categories.map((cat) => {
                  const active = categoryId === cat.id;
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => setCategoryId(cat.id)}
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
          </View>

          <AppInput
            label="Details (optional)"
            placeholder="Any preferred size, condition, or locality"
            multiline
            maxLength={1000}
            value={description}
            onChangeText={setDescription}
          />

          <AppButton label="Post Wish" loading={mutation.isPending} onPress={submit} />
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
    padding: spacing.xl,
    gap: spacing.lg,
  },
  group: {
    gap: spacing.xs + 2,
  },
  label: {
    ...typography.label,
    fontSize: 13,
    color: colors.secondary,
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
