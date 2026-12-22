import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Pencil, Plus, Trash2 } from 'lucide-react-native';
import type { RootStackParamList } from '@/app/navigation/types';
import {
  BottomSheetModal,
  PrimaryButton,
  ScreenHeader,
  SegmentedPillTabs,
  TextField,
  type SegmentOption,
} from '@/components';
import type { PromoPlacement } from '@/services/api/types';
import {
  contentErrorMessage,
  createBanner,
  deleteBanner,
  signInContentAdmin,
  signOutContentAdmin,
  updateBanner,
} from '@/services/firebase/contentRepository';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { BannerFormSheet } from '../components/BannerFormSheet';
import { useRemoteBanners } from '../hooks/useRemoteBanners';
import {
  bannerToForm,
  sortBanners,
  validateBannerInput,
  type BannerDoc,
  type BannerFormErrors,
  type BannerFormValues,
} from '../utils/remoteContent';

type Props = NativeStackScreenProps<RootStackParamList, 'ContentAdmin'>;

const PLACEMENT_TABS: readonly SegmentOption<PromoPlacement>[] = [
  { key: 'prelogin', label: 'Pra-login' },
  { key: 'dashboard', label: 'Beranda' },
];

/**
 * Content admin for the promo banners stored in Firestore (create, read, update, delete).
 * Writes are allowed by firestore.rules only for accounts listed in `content_admins`.
 */
export function ContentAdminScreen({ navigation }: Props) {
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  // Leaving the screen by any route (header, Android Back, gesture) ends the admin session.
  useEffect(
    () => () => {
      void signOutContentAdmin().catch(() => undefined);
    },
    []
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Kelola Konten" onBack={() => navigation.goBack()} />
      {adminEmail ? (
        <BannerManager adminEmail={adminEmail} onSignedOut={() => setAdminEmail(null)} />
      ) : (
        <AdminSignIn onSignedIn={setAdminEmail} />
      )}
    </SafeAreaView>
  );
}

function AdminSignIn({ onSignedIn }: { onSignedIn: (email: string) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const handleSignIn = async () => {
    if (!email.trim() || !password) {
      setError('Isi email dan kata sandi admin.');
      return;
    }
    setIsBusy(true);
    setError(null);
    try {
      onSignedIn(await signInContentAdmin(email, password));
    } catch (signInError) {
      setError(contentErrorMessage(signInError));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <View style={styles.signIn}>
      <Text style={styles.lead}>
        Masuk dengan akun admin konten untuk mengubah banner promo. Akun ini terpisah dari akun
        nasabah.
      </Text>
      <TextField
        label="Email admin"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        editable={!isBusy}
      />
      <TextField
        label="Kata sandi"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        editable={!isBusy}
        errorText={error}
      />
      <PrimaryButton
        label={isBusy ? 'Memeriksa…' : 'Masuk'}
        disabled={isBusy}
        onPress={() => void handleSignIn()}
      />
    </View>
  );
}

function BannerManager({
  adminEmail,
  onSignedOut,
}: {
  adminEmail: string;
  onSignedOut: () => void;
}) {
  const showToast = useUiStore((s) => s.showToast);
  const [placement, setPlacement] = useState<PromoPlacement>('prelogin');
  const remote = useRemoteBanners(placement);
  const banners = useMemo(() => sortBanners(remote.banners), [remote.banners]);

  const [editing, setEditing] = useState<BannerDoc | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [formErrors, setFormErrors] = useState<BannerFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<BannerDoc | null>(null);

  const openForm = (banner: BannerDoc | null) => {
    setEditing(banner);
    setFormErrors({});
    setFormKey((key) => key + 1);
    setIsFormOpen(true);
  };

  const handleSubmit = async (values: BannerFormValues) => {
    const result = validateBannerInput(values, editing?.placement ?? placement);
    if (!result.ok) {
      setFormErrors(result.errors);
      return;
    }
    setIsSaving(true);
    try {
      if (editing) await updateBanner(editing.id, result.value);
      else await createBanner(result.value);
      setIsFormOpen(false);
      showToast(editing ? 'Banner diperbarui.' : 'Banner ditambahkan.');
    } catch (error) {
      showToast(contentErrorMessage(error), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = async (banner: BannerDoc, active: boolean) => {
    try {
      await updateBanner(banner.id, { active });
    } catch (error) {
      showToast(contentErrorMessage(error), 'error');
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    try {
      await deleteBanner(target.id);
      showToast('Banner dihapus.');
    } catch (error) {
      showToast(contentErrorMessage(error), 'error');
    }
  };

  const handleSignOut = async () => {
    await signOutContentAdmin().catch(() => undefined);
    onSignedOut();
  };

  const editingValues = useMemo(() => (editing ? bannerToForm(editing) : null), [editing]);

  return (
    <View style={styles.manager}>
      <View style={styles.adminRow}>
        <Text style={styles.adminText} numberOfLines={1}>
          Masuk sebagai {adminEmail}
        </Text>
        <Pressable onPress={() => void handleSignOut()} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.signOut}>Keluar</Text>
        </Pressable>
      </View>

      <SegmentedPillTabs options={PLACEMENT_TABS} value={placement} onChange={setPlacement} />

      <FlatList
        data={banners}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          remote.status === 'loading' ? (
            <ActivityIndicator color={colors.brandOrange} style={styles.loader} />
          ) : (
            <Text style={styles.empty}>
              {remote.status === 'error'
                ? 'Banner belum bisa dimuat. Periksa koneksi internet.'
                : 'Belum ada banner di sini. App memakai banner bawaan sampai kamu menambah satu.'}
            </Text>
          )
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={[styles.swatch, { backgroundColor: item.bgColor }]} />
            <View style={styles.rowText}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.rowSub} numberOfLines={1}>
                Urutan {item.order}
                {item.periodLabel ? `, ${item.periodLabel}` : ''}
              </Text>
            </View>
            <Switch
              value={item.active}
              onValueChange={(active) => void handleToggle(item, active)}
              trackColor={{ true: colors.brandOrange, false: colors.borderLight }}
              accessibilityLabel={`Tampilkan ${item.title}`}
            />
            <Pressable
              onPress={() => openForm(item)}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel={`Ubah ${item.title}`}
            >
              <Pencil size={18} color={colors.textPrimary} />
            </Pressable>
            <Pressable
              onPress={() => setPendingDelete(item)}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel={`Hapus ${item.title}`}
            >
              <Trash2 size={18} color={colors.expenseCoral} />
            </Pressable>
          </View>
        )}
      />

      <PrimaryButton
        label="Tambah banner"
        leftIcon={<Plus size={20} color={colors.textPrimary} />}
        onPress={() => openForm(null)}
      />

      <BannerFormSheet
        key={formKey}
        visible={isFormOpen}
        initialValues={editingValues}
        isSaving={isSaving}
        errors={formErrors}
        onSubmit={(values) => void handleSubmit(values)}
        onClose={() => !isSaving && setIsFormOpen(false)}
      />

      <BottomSheetModal visible={pendingDelete !== null} onClose={() => setPendingDelete(null)}>
        <Text style={styles.confirmTitle}>Hapus banner ini?</Text>
        <Text style={styles.confirmText}>
          {`"${pendingDelete?.title ?? ''}" langsung hilang dari app semua nasabah.`}
        </Text>
        <View style={styles.confirmActions}>
          <PrimaryButton label="Hapus" variant="dark" onPress={() => void handleDelete()} />
          <PrimaryButton label="Batal" variant="secondary" onPress={() => setPendingDelete(null)} />
        </View>
      </BottomSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  signIn: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  lead: {
    ...typography.body,
    color: colors.textSecondary,
  },
  manager: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  adminRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  adminText: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
  },
  signOut: {
    ...typography.captionMedium,
    color: colors.brandOrangeDark,
  },
  list: {
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    flexGrow: 1,
  },
  loader: {
    marginTop: spacing.xxl,
  },
  empty: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xxl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  swatch: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  rowSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  iconBtn: {
    padding: spacing.xs + 2,
  },
  confirmTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  confirmText: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  confirmActions: {
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
});
