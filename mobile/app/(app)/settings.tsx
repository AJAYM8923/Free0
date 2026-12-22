import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../../components/ui/AppButton';
import { AppInput } from '../../components/ui/AppInput';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { colors, fonts, radius, spacing, typography } from '../../constants/theme';
import { deleteMe, fetchMe, logoutUser } from '../../services/auth';
import { getApiErrorMessage } from '../../services/errors';
import { clearTokens } from '../../services/tokenStorage';
import { useAuthStore } from '../../store/authStore';

export default function SettingsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const resetAuth = useAuthStore((state) => state.resetAuth);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data: me } = useQuery({ queryKey: ['me'], queryFn: fetchMe });

  const signOutLocally = async () => {
    await clearTokens();
    queryClient.clear();
    resetAuth();
    router.replace('/(auth)/welcome');
  };

  const logoutMutation = useMutation({
    mutationFn: logoutUser,
    onSettled: () => {
      void signOutLocally();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (currentPassword: string) => deleteMe(currentPassword),
    onSuccess: () => {
      setDeleteOpen(false);
      setPassword('');
      void signOutLocally();
    },
    onError: (error) => {
      setDeleteError(getApiErrorMessage(error, 'Unable to delete your account.'));
    },
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Settings" />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>Account settings</Text>

        <View style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>ACCOUNT</Text>
          <View style={styles.groupCard}>
            <View style={[styles.infoRow, styles.rowBorder]}>
              <Text style={styles.rowTitle}>Email</Text>
              <Text style={styles.rowValue} numberOfLines={1}>
                {me?.email ?? '—'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.rowTitle}>Verification</Text>
              <View
                style={[
                  styles.verifyPill,
                  me?.email_verified ? styles.verifyYes : styles.verifyNo,
                ]}
              >
                <Text
                  style={[
                    styles.verifyText,
                    me?.email_verified ? styles.verifyTextYes : styles.verifyTextNo,
                  ]}
                >
                  {me?.email_verified ? 'Verified' : 'Not verified'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>PROFILE & PRIVACY</Text>
          <View style={styles.groupCard}>
            <Pressable
              onPress={() => router.push('/(app)/edit-profile')}
              style={({ pressed }) => [
                styles.linkRow,
                styles.rowBorder,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="person-outline" size={22} color={colors.primary} />
              <Text style={styles.linkLabel}>Edit profile</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => router.push('/(app)/blocked-users')}
              style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
            >
              <Ionicons name="ban-outline" size={22} color={colors.primary} />
              <Text style={styles.linkLabel}>Blocked users</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.groupCard}>
          <Pressable
            onPress={() => setLogoutOpen(true)}
            style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
          >
            <Ionicons name="log-out-outline" size={22} color={colors.primary} />
            <Text style={styles.linkLabel}>Log out</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.dangerBlock}>
          <Pressable
            onPress={() => {
              setDeleteError(null);
              setPassword('');
              setDeleteOpen(true);
            }}
            style={styles.deleteRow}
          >
            <Ionicons name="trash-outline" size={20} color={colors.error} />
            <Text style={styles.deleteLabel}>Delete account</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.error} />
          </Pressable>
          <Text style={styles.dangerHint}>
            Deleting your account removes your profile details and signs you out on all devices.
          </Text>
        </View>
      </ScrollView>

      <Modal
        visible={logoutOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLogoutOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Log out</Text>
            <Text style={styles.modalBody}>Are you sure you want to log out of Free0?</Text>
            <AppButton
              label="Log out"
              variant="danger"
              loading={logoutMutation.isPending}
              onPress={() => {
                setLogoutOpen(false);
                logoutMutation.mutate();
              }}
            />
            <AppButton
              label="Cancel"
              variant="secondary"
              onPress={() => setLogoutOpen(false)}
              disabled={logoutMutation.isPending}
            />
          </View>
        </View>
      </Modal>

      <Modal
        visible={deleteOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Delete account?</Text>
            <Text style={styles.modalBody}>
              This permanently removes your personal profile details and signs you out of all devices. Enter your password to confirm.
            </Text>
            {deleteError && <ErrorBanner message={deleteError} />}
            <AppInput
              label="Current password"
              leftIcon="lock-closed-outline"
              placeholder="Enter password"
              isPassword
              autoCapitalize="none"
              value={password}
              onChangeText={setPassword}
            />
            <AppButton
              label="Confirm delete"
              variant="danger"
              loading={deleteMutation.isPending}
              onPress={() => {
                if (!password) {
                  setDeleteError('Enter your password to continue.');
                  return;
                }
                setDeleteError(null);
                deleteMutation.mutate(password);
              }}
            />
            <AppButton
              label="Cancel"
              variant="secondary"
              onPress={() => setDeleteOpen(false)}
              disabled={deleteMutation.isPending}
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
  container: {
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    gap: spacing.xl,
  },
  pageTitle: {
    ...typography.display,
    color: colors.textPrimary,
  },
  sectionBlock: {
    gap: spacing.md,
  },
  sectionLabel: {
    ...typography.sectionLabel,
    color: colors.textSecondary,
  },
  groupCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    minHeight: 60,
  },
  rowTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  rowValue: {
    ...typography.body,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  verifyPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  verifyYes: {
    backgroundColor: colors.mint,
  },
  verifyNo: {
    backgroundColor: colors.free,
  },
  verifyText: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  verifyTextYes: {
    color: colors.primary,
  },
  verifyTextNo: {
    color: '#6E500A',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    minHeight: 62,
  },
  pressed: {
    backgroundColor: colors.surfaceMuted,
  },
  linkLabel: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  dangerBlock: {
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    marginTop: spacing.xs,
  },
  deleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
  },
  deleteLabel: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.error,
  },
  dangerHint: {
    ...typography.caption,
    color: colors.textSecondary,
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
  modalTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  modalBody: {
    ...typography.body,
    color: colors.textSecondary,
  },
});
