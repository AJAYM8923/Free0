import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../../components/ui/AppButton';
import { AppInput } from '../../components/ui/AppInput';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { colors, radius, spacing, typography } from '../../constants/theme';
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

  const { data: me } = useQuery({
    queryKey: ['me'],
    queryFn: fetchMe,
  });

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

  const confirmLogout = () => {
    setLogoutOpen(true);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Settings" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Email</Text>
            <Text style={styles.rowValue}>{me?.email ?? '—'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Verification</Text>
            <Text style={styles.rowValue}>
              {me?.email_verified ? 'Verified' : 'Pending launch rollout'}
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <AppButton
            label="Edit Profile"
            variant="secondary"
            onPress={() => router.push('/(app)/edit-profile')}
          />
          <AppButton
            label="Blocked Users"
            variant="secondary"
            onPress={() => router.push('/(app)/blocked-users')}
          />
          <AppButton
            label="Log Out"
            variant="secondary"
            onPress={confirmLogout}
            loading={logoutMutation.isPending}
          />
        </View>

        <View style={styles.dangerCard}>
          <Text style={styles.dangerTitle}>Danger Zone</Text>
          <Text style={styles.dangerBody}>
            Deleting your account removes your personal profile details and signs
            you out of all devices.
          </Text>
          <AppButton
            label="Delete Account"
            variant="danger"
            onPress={() => {
              setDeleteError(null);
              setPassword('');
              setDeleteOpen(true);
            }}
          />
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
            <Text style={styles.modalBody}>
              Are you sure you want to log out of Free0?
            </Text>
            <View style={styles.modalActions}>
              <AppButton
                label="Cancel"
                variant="secondary"
                onPress={() => setLogoutOpen(false)}
                disabled={logoutMutation.isPending}
              />
              <AppButton
                label="Log Out"
                variant="danger"
                loading={logoutMutation.isPending}
                onPress={() => {
                  setLogoutOpen(false);
                  logoutMutation.mutate();
                }}
              />
            </View>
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
            <Text style={styles.modalTitle}>Delete Account</Text>
            <Text style={styles.modalBody}>
              Enter your current password to permanently deactivate and anonymize
              your Free0 account.
            </Text>

            {deleteError && <ErrorBanner message={deleteError} />}

            <AppInput
              label="Current password"
              placeholder="Enter password"
              isPassword
              autoCapitalize="none"
              value={password}
              onChangeText={setPassword}
            />

            <View style={styles.modalActions}>
              <AppButton
                label="Cancel"
                variant="secondary"
                onPress={() => setDeleteOpen(false)}
                disabled={deleteMutation.isPending}
              />
              <AppButton
                label="Confirm Delete"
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
            </View>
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
    padding: spacing.xl,
    gap: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  rowValue: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '500',
    flexShrink: 1,
    textAlign: 'right',
  },
  actions: {
    gap: spacing.md,
  },
  dangerCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.errorSoft,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    marginTop: spacing.md,
  },
  dangerTitle: {
    ...typography.subtitle,
    color: colors.error,
  },
  dangerBody: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  modalTitle: {
    ...typography.title,
    color: colors.secondary,
  },
  modalBody: {
    ...typography.body,
    color: colors.textSecondary,
  },
  modalActions: {
    gap: spacing.sm,
  },
});
