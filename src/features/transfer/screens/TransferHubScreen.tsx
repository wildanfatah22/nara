import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CalendarClock,
  Plus,
  Search,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { BrandedLoader, SegmentedPillTabs } from '@/components';
import { ApiClientError, type RecipientItem, type RecipientTab } from '@/services/api/types';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import {
  SaveRecipientSheet,
  type SaveRecipientTarget,
} from '../components/SaveRecipientSheet';
import { useInquiryMutation, useRecipients } from '../hooks/useTransferData';

type Props = NativeStackScreenProps<RootStackParamList, 'TransferHub'>;

const TAB_OPTIONS = [
  { key: 'saved', label: 'Tersimpan' },
  { key: 'recent', label: 'Terakhir' },
] as const;

type ListRow =
  | { kind: 'header'; key: string; letter: string }
  | { kind: 'item'; key: string; item: RecipientItem };

export function TransferHubScreen({ navigation }: Props) {
  const openComingSoon = useUiStore((s) => s.openComingSoon);
  const showToast = useUiStore((s) => s.showToast);

  const [activeTab, setActiveTab] = useState<RecipientTab>('saved');
  const [searchQuery, setSearchQuery] = useState('');
  const [saveTarget, setSaveTarget] = useState<SaveRecipientTarget | null>(null);

  const recipientsQuery = useRecipients(activeTab, searchQuery);
  const inquiryMutation = useInquiryMutation();

  const data = recipientsQuery.data;
  const savedCount = data?.savedCount ?? 0;
  const savedLimit = data?.savedLimit ?? 250;
  const items = data?.items ?? [];

  const rows: ListRow[] = useMemo(() => {
    if (activeTab === 'recent') {
      return items.map((item) => ({ kind: 'item', key: item.id, item }));
    }

    const grouped: ListRow[] = [];
    let currentLetter = '';
    for (const item of items) {
      const firstLetter = (item.aliasName[0] ?? '#').toUpperCase();
      if (firstLetter !== currentLetter) {
        currentLetter = firstLetter;
        grouped.push({ kind: 'header', key: `hdr_${firstLetter}`, letter: firstLetter });
      }
      grouped.push({ kind: 'item', key: item.id, item });
    }
    return grouped;
  }, [activeTab, items]);

  const handleSelectRecipient = (recipient: RecipientItem) => {
    inquiryMutation.mutate(
      {
        type: 'ACCOUNT',
        bankCode: recipient.bankCode,
        accountNumber: recipient.accountNumber,
        transferMethod: 'BI_FAST',
      },
      {
        onSuccess: (inquiry) => {
          navigation.navigate('TransferDetail', { inquiry });
        },
        onError: (err) => {
          const msg =
            err instanceof ApiClientError
              ? err.message
              : 'Gagal memuat detail rekening penerima.';
          showToast(msg, 'error');
        },
      }
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* AppBar */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          accessibilityLabel="Kembali"
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Transfer</Text>
        <View style={styles.headerSpacer} />
      </View>

      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.topSection}>
            {/* Horizontal Shortcut Cards */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.shortcutRow}
            >
              <Pressable
                onPress={() => navigation.navigate('NewRecipient')}
                style={({ pressed }) => [styles.shortcutCard, pressed && styles.pressed]}
              >
                <View style={styles.shortcutIconWrap}>
                  <UserPlus size={20} color={colors.textPrimary} />
                </View>
                <Text style={styles.shortcutLabel}>Penerima Baru</Text>
              </Pressable>

              <Pressable
                onPress={() => openComingSoon('Transfer Diri Sendiri')}
                style={({ pressed }) => [styles.shortcutCard, pressed && styles.pressed]}
              >
                <View style={styles.shortcutIconWrap}>
                  <UserCheck size={20} color={colors.textPrimary} />
                </View>
                <Text style={styles.shortcutLabel}>Diri Sendiri</Text>
              </Pressable>

              <Pressable
                onPress={() => openComingSoon('Grup Baru')}
                style={({ pressed }) => [styles.shortcutCard, pressed && styles.pressed]}
              >
                <View style={styles.shortcutIconWrap}>
                  <Users size={20} color={colors.textPrimary} />
                </View>
                <Text style={styles.shortcutLabel}>Grup Baru</Text>
              </Pressable>

              <Pressable
                onPress={() => openComingSoon('Jadwal Transfer')}
                style={({ pressed }) => [styles.shortcutCard, pressed && styles.pressed]}
              >
                <View style={styles.shortcutIconWrap}>
                  <CalendarClock size={20} color={colors.textPrimary} />
                </View>
                <Text style={styles.shortcutLabel}>Jadwal Transfer</Text>
              </Pressable>
            </ScrollView>

            {/* Favorit & Search when saved recipients exist */}
            {savedCount > 0 ? (
              <View style={styles.savedExtras}>
                <Text style={styles.favTitle}>Favorit kamu</Text>
                <Pressable
                  onPress={() => openComingSoon('Tambah Penerima Favorit')}
                  style={({ pressed }) => [styles.favCard, pressed && styles.pressed]}
                >
                  <View style={styles.favPlusCircle}>
                    <Plus size={18} color={colors.brandOrangeDark} />
                  </View>
                  <View style={styles.favInfo}>
                    <Text style={styles.favLabel}>Tambah</Text>
                    <Text style={styles.favDesc}>
                      Tambah penerima favorit, biar lebih mudah cari mereka.
                    </Text>
                  </View>
                </Pressable>

                <View style={styles.searchBox}>
                  <Search size={18} color={colors.textMuted} />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Mau transfer ke siapa hari ini?"
                    placeholderTextColor={colors.textMuted}
                    style={styles.searchInput}
                  />
                </View>
              </View>
            ) : null}

            {/* Segmented Tab */}
            <SegmentedPillTabs<RecipientTab>
              options={TAB_OPTIONS}
              value={activeTab}
              onChange={setActiveTab}
              activeVariant="lime"
            />

            {/* Saved counter header */}
            {activeTab === 'saved' && savedCount > 0 ? (
              <View style={styles.counterRow}>
                <Text style={styles.counterText}>
                  {savedCount}/{savedLimit} penerima
                </Text>
                <Pressable onPress={() => openComingSoon('Ubah Daftar Penerima')}>
                  <Text style={styles.ubahLink}>Ubah</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <View style={styles.emptyArt}>
              <UserPlus size={28} color={colors.brandOrangeDark} />
            </View>
            <Text style={styles.emptyTitle}>
              {activeTab === 'saved'
                ? 'Kamu belum pernah simpan penerima'
                : 'Belum ada transaksi terakhir'}
            </Text>
            <Text style={styles.emptyDesc}>
              {activeTab === 'saved'
                ? 'Yuk, transfer sekarang dan simpan penerimanya. Nanti kalau mau transfer, bisa langsung pilih dari daftar ini.'
                : 'Riwayat transfer terakhirmu akan tampil di sini.'}
            </Text>
          </View>
        }
        renderItem={({ item: row }) => {
          if (row.kind === 'header') {
            return <Text style={styles.sectionLetter}>{row.letter}</Text>;
          }

          const recipient = row.item;
          return (
            <Pressable
              onPress={() => handleSelectRecipient(recipient)}
              style={({ pressed }) => [styles.recipientRow, pressed && styles.pressed]}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{recipient.initials}</Text>
              </View>
              <View style={styles.recipientInfo}>
                <Text style={styles.recipientName} numberOfLines={1}>
                  {recipient.aliasName}
                </Text>
                <Text style={styles.recipientSub}>
                  {recipient.bankName} · {recipient.accountNumber}
                </Text>
              </View>
              {activeTab === 'recent' ? (
                <Pressable
                  hitSlop={10}
                  onPress={() =>
                    setSaveTarget({
                      defaultAlias: recipient.accountHolderName,
                      bankCode: recipient.bankCode,
                      bankName: recipient.bankName,
                      accountNumber: recipient.accountNumber,
                    })
                  }
                  accessibilityLabel="Simpan penerima"
                >
                  {recipient.isSaved ? (
                    <BookmarkCheck size={20} color={colors.brandTealPressed} />
                  ) : (
                    <Bookmark size={20} color={colors.textSecondary} />
                  )}
                </Pressable>
              ) : null}
            </Pressable>
          );
        }}
      />

      <SaveRecipientSheet
        target={saveTarget}
        onClose={() => setSaveTarget(null)}
        onSaved={() => setActiveTab('saved')}
      />

      <BrandedLoader visible={inquiryMutation.isPending} variant="overlay" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  headerSpacer: {
    width: 36,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  topSection: {
    gap: spacing.lg,
    marginBottom: spacing.md,
  },
  shortcutRow: {
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  shortcutCard: {
    width: 102,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    gap: spacing.sm,
  },
  shortcutIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutLabel: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  savedExtras: {
    gap: spacing.md,
  },
  favTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  favCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  favPlusCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.tileOrange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favInfo: {
    flex: 1,
    gap: 2,
  },
  favLabel: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  favDesc: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 46,
    backgroundColor: colors.bgPrimary,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  counterText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  ubahLink: {
    ...typography.captionMedium,
    color: colors.brandOrangeDark,
    fontWeight: '700',
  },
  sectionLetter: {
    ...typography.captionMedium,
    color: colors.textSecondary,
    fontWeight: '700',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  recipientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.bgSecondary,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.infoMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.bodyBold,
    color: '#1E7A6D',
  },
  recipientInfo: {
    flex: 1,
    gap: 2,
  },
  recipientName: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  recipientSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  emptyArt: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.tileOrange,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptyDesc: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  pressed: {
    opacity: 0.72,
  },
});
