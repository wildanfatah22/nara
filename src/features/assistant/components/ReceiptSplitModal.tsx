import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Camera, Check, Receipt, Sparkles, X } from 'lucide-react-native';
import { BottomSheetModal, PrimaryButton, SkeletonShimmer } from '@/components';
import type {
  ReceiptScanResponse,
  SplitBillCreateRequest,
  SplitBillParticipantShare,
} from '@/services/api/types';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { useScanReceiptMutation } from '../hooks/useSplitBill';

interface ReceiptSplitModalProps {
  visible: boolean;
  onClose: () => void;
  onCreateSplitBill: (payload: SplitBillCreateRequest) => void;
  isBusy?: boolean;
}

interface ParticipantPreset {
  id: string;
  name: string;
  initials: string;
  isSelf: boolean;
}

const PARTICIPANTS: readonly ParticipantPreset[] = [
  { id: 'self', name: 'Nara (Kamu)', initials: 'NP', isSelf: true },
  { id: 'rcp_02', name: 'SITI RAHMAWATI', initials: 'SR', isSelf: false },
  { id: 'rcp_04', name: 'DEWI LESTARI', initials: 'DL', isSelf: false },
  { id: 'rcp_03', name: 'RAMA PRATAMA', initials: 'RP', isSelf: false },
] as const;

const RECEIPT_SAMPLES = [
  { id: 'rcpt_menteng_01', label: 'Struk Resto Menteng Raya' },
  { id: 'rcpt_kopi_02', label: 'Struk Kopi Kenangan Kemang' },
] as const;

export function ReceiptSplitModal({
  visible,
  onClose,
  onCreateSplitBill,
  isBusy = false,
}: ReceiptSplitModalProps) {
  const scanMutation = useScanReceiptMutation();
  const [receipt, setReceipt] = useState<ReceiptScanResponse | null>(null);
  // itemId -> ids of the participants sharing that item
  const [itemAssignees, setItemAssignees] = useState<Record<string, string[]>>({});

  const handleScanSample = (sampleId: string) => {
    scanMutation.mutate(sampleId, {
      onSuccess: (scanned) => {
        setReceipt(scanned);
        const initial: Record<string, string[]> = {};
        scanned.items.forEach((item, idx) => {
          const defaultPart = PARTICIPANTS[idx % PARTICIPANTS.length];
          initial[item.id] = [defaultPart.id];
        });
        setItemAssignees(initial);
      },
    });
  };

  const toggleAssignee = (itemId: string, participantId: string) => {
    setItemAssignees((prev) => {
      const current = prev[itemId] ?? [];
      const exists = current.includes(participantId);
      const next = exists
        ? current.filter((id) => id !== participantId)
        : [...current, participantId];
      // Every item keeps at least one payer.
      if (next.length === 0) return prev;
      return { ...prev, [itemId]: next };
    });
  };

  const computedShares: SplitBillParticipantShare[] = useMemo(() => {
    if (!receipt) return [];

    const subtotalByUser = new Map<string, number>();
    PARTICIPANTS.forEach((p) => subtotalByUser.set(p.id, 0));

    for (const item of receipt.items) {
      const assignees = itemAssignees[item.id] ?? ['self'];
      const splitCost = Math.floor(item.totalPrice / assignees.length);
      let remainder = item.totalPrice - splitCost * assignees.length;
      for (const pid of assignees) {
        const extra = remainder > 0 ? 1 : 0;
        if (remainder > 0) remainder -= 1;
        subtotalByUser.set(pid, (subtotalByUser.get(pid) ?? 0) + splitCost + extra);
      }
    }

    const activeParticipants = PARTICIPANTS.filter(
      (p) => (subtotalByUser.get(p.id) ?? 0) > 0
    );
    const totalSub = activeParticipants.reduce(
      (sum, p) => sum + (subtotalByUser.get(p.id) ?? 0),
      0
    );

    // Tax/service fee split pro rata; the last participant takes the rounding remainder so the sum equals grandTotal.
    let allocatedFee = 0;
    return activeParticipants.map((p, idx) => {
      const sub = subtotalByUser.get(p.id) ?? 0;
      const isLast = idx === activeParticipants.length - 1;
      const feeShare = isLast
        ? receipt.taxAndServiceFee - allocatedFee
        : Math.round((sub / Math.max(1, totalSub)) * receipt.taxAndServiceFee);
      allocatedFee += feeShare;
      return {
        id: p.id,
        name: p.name,
        initials: p.initials,
        isSelf: p.isSelf,
        shareAmount: sub + feeShare,
      };
    });
  }, [itemAssignees, receipt]);

  const handleConfirmSplit = () => {
    if (!receipt || computedShares.length === 0) return;
    onCreateSplitBill({
      intentId: `intent_ocr_split_${Date.now()}`,
      merchantName: receipt.merchantName,
      totalAmount: receipt.grandTotal,
      participants: computedShares,
    });
    setReceipt(null);
    onClose();
  };

  const handleClose = () => {
    setReceipt(null);
    onClose();
  };

  return (
    <BottomSheetModal
      visible={visible}
      onClose={handleClose}
      sheetStyle={styles.sheet}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Receipt size={18} color={colors.brandOrangeDark} />
          <Text style={styles.title}>Scan Struk Split Bill Per Item</Text>
        </View>
        <Pressable onPress={handleClose} hitSlop={8}>
          <X size={20} color={colors.textSecondary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {!receipt ? (
          <View style={styles.sampleSection}>
            <View style={styles.cameraBox}>
              <Camera size={28} color={colors.brandTealPressed} />
              <Text style={styles.cameraTitle}>Simulasi OCR Struk Restoran</Text>
              <Text style={styles.cameraSub}>
                Pilih contoh struk di bawah untuk langsung memecah menu per teman beserta pajak & layanan.
              </Text>
            </View>

            {scanMutation.isPending ? (
              <View style={styles.skeletonWrap}>
                <SkeletonShimmer height={52} borderRadius={radius.md} />
                <SkeletonShimmer height={52} borderRadius={radius.md} />
              </View>
            ) : (
              <View style={styles.sampleList}>
                {RECEIPT_SAMPLES.map((s) => (
                  <Pressable
                    key={s.id}
                    onPress={() => handleScanSample(s.id)}
                    style={({ pressed }) => [styles.sampleBtn, pressed && styles.pressed]}
                  >
                    <Sparkles size={16} color={colors.brandOrangeDark} />
                    <Text style={styles.sampleText}>{s.label}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        ) : (
          <View style={styles.parsedWrap}>
            <View style={styles.merchantBanner}>
              <View>
                <Text style={styles.merchantName}>{receipt.merchantName}</Text>
                <Text style={styles.merchantMeta}>
                  {receipt.dateLabel} · Pajak/Layanan {formatIDR(receipt.taxAndServiceFee)}
                </Text>
              </View>
              <Pressable onPress={() => setReceipt(null)}>
                <Text style={styles.rescanLink}>Ganti Struk</Text>
              </Pressable>
            </View>

            <Text style={styles.helperHint}>
              Ketuk inisial teman di setiap menu untuk menentukan siapa yang patungan:
            </Text>

            {receipt.items.map((item) => {
              const assigned = itemAssignees[item.id] ?? ['self'];
              return (
                <View key={item.id} style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <Text style={styles.itemName}>
                      {item.name} ({item.quantity}×)
                    </Text>
                    <Text style={styles.itemPrice}>{formatIDR(item.totalPrice)}</Text>
                  </View>

                  <View style={styles.chipRow}>
                    {PARTICIPANTS.map((p) => {
                      const active = assigned.includes(p.id);
                      return (
                        <Pressable
                          key={p.id}
                          onPress={() => toggleAssignee(item.id, p.id)}
                          style={[styles.partChip, active && styles.partChipActive]}
                        >
                          {active ? (
                            <Check size={12} color={colors.textPrimary} />
                          ) : null}
                          <Text
                            style={[
                              styles.partChipText,
                              active && styles.partChipTextActive,
                            ]}
                          >
                            {p.isSelf ? 'Kamu' : p.name.split(' ')[0]}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}

            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>
                Rincian Tagihan (Total {formatIDR(receipt.grandTotal)})
              </Text>
              {computedShares.map((s) => (
                <View key={s.id} style={styles.summaryRow}>
                  <Text style={styles.summaryName}>{s.name}</Text>
                  <Text style={styles.summaryAmount}>{formatIDR(s.shareAmount)}</Text>
                </View>
              ))}
            </View>

            <PrimaryButton
              label={isBusy ? 'Membuat Link Patungan...' : 'Buat Tagihan Split Bill Akurat'}
              disabled={isBusy}
              onPress={handleConfirmSplit}
            />
          </View>
        )}
      </ScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    maxHeight: '84%',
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
  scrollContent: {
    paddingBottom: spacing.md,
  },
  sampleSection: {
    gap: spacing.md,
  },
  cameraBox: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.infoMint,
    borderWidth: 1,
    borderColor: colors.brandTeal,
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  cameraTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  cameraSub: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  skeletonWrap: {
    gap: spacing.sm,
  },
  sampleList: {
    gap: spacing.sm,
  },
  sampleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  sampleText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  parsedWrap: {
    gap: spacing.md,
  },
  merchantBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.bgSecondary,
  },
  merchantName: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  merchantMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  rescanLink: {
    ...typography.captionMedium,
    color: colors.brandOrangeDark,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  helperHint: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  itemCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.sm,
  },
  itemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  itemName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    flex: 1,
  },
  itemPrice: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  partChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgSecondary,
  },
  partChipActive: {
    backgroundColor: colors.brandLime,
    borderColor: colors.brandLime,
  },
  partChipText: {
    ...typography.micro,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  partChipTextActive: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
  summaryCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.infoMint,
    gap: spacing.xs + 2,
  },
  summaryTitle: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
    marginBottom: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryName: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  summaryAmount: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
