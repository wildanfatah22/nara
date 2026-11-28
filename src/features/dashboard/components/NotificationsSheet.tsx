import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  ChevronRight,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react-native';
import { useSahabatWondr } from '@/features/assistant/hooks/useSahabatWondr';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';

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
  const insets = useSafeAreaInsets();
  const { schedules, rewardsWallet } = useSahabatWondr();

  const activeOrOfferedQuests =
    rewardsWallet?.quests.filter(
      (q) => q.status === 'OFFERED' || q.status === 'ACTIVE'
    ) ?? [];
  const availableVouchers =
    rewardsWallet?.vouchers.filter((v) => v.status === 'AVAILABLE') ?? [];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, spacing.lg) },
          ]}
        >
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
            <Pressable
              onPress={() => {
                onClose();
                onOpenWrapped();
              }}
              style={({ pressed }) => [styles.itemCard, pressed && styles.pressed]}
            >
              <View style={[styles.iconBadge, styles.iconLime]}>
                <Sparkles size={18} color={colors.textPrimary} />
              </View>
              <View style={styles.itemBody}>
                <Text style={styles.itemTitle}>
                  wondr Wrapped · November 2026 Siap!
                </Text>
                <Text style={styles.itemSub}>
                  Intip kategori terfavorit, jam aktif & kartu RPG pribadimu. Ketuk untuk lihat.
                </Text>
              </View>
              <ChevronRight size={18} color={colors.textSecondary} />
            </Pressable>

            {/* Proactive Spending Anomaly Notification */}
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
                <Text style={styles.itemTitle}>
                  Peringatan Pengeluaran Makanan & Minuman
                </Text>
                <Text style={styles.itemSub}>
                  Bulan ini naik signifikan dibanding baseline. Tap untuk analisis Sahabat Wondr.
                </Text>
              </View>
              <ChevronRight size={18} color={colors.textSecondary} />
            </Pressable>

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
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    maxHeight: '72%',
    backgroundColor: colors.bgPrimary,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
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
