import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  ChevronRight,
  Trophy,
  X,
} from 'lucide-react-native';
import { BottomSheetModal, NaraMascot } from '@/components';
import { usePrivacyVault } from '@/features/assistant/hooks/usePrivacyVault';
import { useRecurringSchedules } from '@/features/assistant/hooks/useRecurringSchedules';
import { useRewardsWallet } from '@/features/assistant/hooks/useRewards';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { formatPeriodMonthYear } from '@/utils/periodUtils';

interface NotificationsSheetProps {
  visible: boolean;
  onClose: () => void;
  onAskSahabat: (prompt: string) => void;
  onOpenRewards: () => void;
  onOpenWrapped: () => void;
}

export function NotificationsSheet({
  visible,
  onClose,
  onAskSahabat,
  onOpenRewards,
  onOpenWrapped,
}: NotificationsSheetProps) {
  const selectedPeriod = useUiStore((s) => s.selectedInsightPeriod);
  const { data: schedules = [] } = useRecurringSchedules();
  const { data: rewardsWallet } = useRewardsWallet();
  const { privacySettings } = usePrivacyVault();
  const allowWrapped = privacySettings?.allowWrappedAnalytics !== false;
  const allowAnomaly = privacySettings?.allowAnomalyAnalysis !== false;

  const activeOrOfferedQuests =
    rewardsWallet?.quests.filter(
      (q) => q.status === 'OFFERED' || q.status === 'ACTIVE'
    ) ?? [];
  const availableVouchers =
    rewardsWallet?.vouchers.filter((v) => v.status === 'AVAILABLE') ?? [];

  return (
    <BottomSheetModal visible={visible} onClose={onClose} sheetStyle={styles.sheet}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Bell size={18} color={colors.textPrimary} />
          <Text style={styles.title}>Notifikasi Pintar</Text>
        </View>
        <Pressable
          onPress={onClose}
          style={styles.closeBtn}
          accessibilityLabel="Tutup notifikasi"
        >
          <X size={20} color={colors.textSecondary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {/* wondr Wrapped Notification */}
        {allowWrapped ? (
          <Pressable
            onPress={() => {
              onClose();
              onOpenWrapped();
            }}
            style={({ pressed }) => [styles.itemCard, pressed && styles.pressed]}
          >
            <View style={[styles.iconBadge, styles.iconLime]}>
              <NaraMascot variant="head" size={32} backdrop="ivory" />
            </View>
            <View style={styles.itemBody}>
              <Text style={styles.itemTitle}>
                wondr Wrapped · {formatPeriodMonthYear(selectedPeriod)} Siap!
              </Text>
              <Text style={styles.itemSub}>
                Intip kategori terfavorit, jam aktif & kartu RPG pribadimu. Ketuk untuk lihat.
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </Pressable>
        ) : null}

        {/* Proactive Spending Anomaly Notification */}
        {allowAnomaly ? (
          <Pressable
            onPress={() => {
              onClose();
              onAskSahabat('Kenapa pengeluaran bulan ini bengkak?');
            }}
            style={({ pressed }) => [styles.itemCard, pressed && styles.pressed]}
          >
            <View style={[styles.iconBadge, styles.iconDanger]}>
              <AlertTriangle size={18} color={colors.expenseCoral} />
            </View>
            <View style={styles.itemBody}>
              {/* Not computed here: the chat runs the real baseline check after the tap. */}
              <Text style={styles.itemTitle}>Cek pengeluaran bulan ini</Text>
              <Text style={styles.itemSub}>
                Tap supaya NARA cek kategori yang naik dibanding biasanya.
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </Pressable>
        ) : null}

        {/* Pending Recurring Schedules */}
        {schedules.map((sched) => (
          <Pressable
            key={sched.id}
            onPress={() => {
              onClose();
              onAskSahabat(`Transfer ke ${sched.recipientName} ${sched.amount}`);
            }}
            style={({ pressed }) => [styles.itemCard, pressed && styles.pressed]}
          >
            <View style={[styles.iconBadge, styles.iconTeal]}>
              <CalendarClock size={18} color={colors.brandTealPressed} />
            </View>
            <View style={styles.itemBody}>
              <Text style={styles.itemTitle}>
                Pengingat Jadwal Rutin · {sched.title}
              </Text>
              <Text style={styles.itemSub}>
                {sched.recipientName} · {formatIDR(sched.amount)} ({sched.nextDueDateLabel})
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </Pressable>
        ))}

        {/* Quest & Voucher Updates */}
        {activeOrOfferedQuests.length > 0 || availableVouchers.length > 0 ? (
          <Pressable
            onPress={() => {
              onClose();
              onOpenRewards();
            }}
            style={({ pressed }) => [styles.itemCard, pressed && styles.pressed]}
          >
            <View style={[styles.iconBadge, styles.iconLime]}>
              <Trophy size={18} color={colors.textPrimary} />
            </View>
            <View style={styles.itemBody}>
              <Text style={styles.itemTitle}>
                {activeOrOfferedQuests.length} Quest Hemat &{' '}
                {availableVouchers.length} Voucher Aktif
              </Text>
              <Text style={styles.itemSub}>
                Pantau batas pengeluaran quest dan tukarkan voucher saat bayar QRIS.
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </ScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    maxHeight: '72%',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.bgSecondary,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDanger: {
    backgroundColor: '#FEE2E2',
  },
  iconTeal: {
    backgroundColor: colors.infoMint,
  },
  iconLime: {
    backgroundColor: colors.brandLime,
  },
  itemBody: {
    flex: 1,
    gap: 2,
  },
  itemTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  itemSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  pressed: {
    opacity: 0.78,
  },
});
