import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Landmark,
} from 'lucide-react-native';
import type { AccountItem } from '@/services/api/types';
import { colors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';

interface SourceAccountPickerModalProps {
  visible: boolean;
  accounts: AccountItem[];
  selectedAccountId: string | undefined;
  onSelect: (account: AccountItem) => void;
  onClose: () => void;
}

/**
 * Full-screen Pilih Sumber Dana picker matching wondr reference screenshot.
 */
export function SourceAccountPickerModal({
  visible,
  accounts,
  selectedAccountId,
  onSelect,
  onClose,
}: SourceAccountPickerModalProps) {
  const [savingsExpanded, setSavingsExpanded] = useState(true);
  const [creditExpanded, setCreditExpanded] = useState(false);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Left-aligned AppBar */}
        <View style={styles.header}>
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            accessibilityLabel="Kembali"
          >
            <ArrowLeft size={22} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.headerTitle}>Pilih sumber dana</Text>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.subtitle}>
            Pastiin kamu pilih sumber dana yang saldonya cukup untuk transaksi ya.
          </Text>

          {/* Tabungan & Giro Section */}
          <Pressable
            onPress={() => setSavingsExpanded((prev) => !prev)}
            style={styles.groupHeader}
          >
            <View style={styles.groupLeft}>
              <Landmark size={18} color={colors.brandTealPressed} />
              <Text style={styles.groupTitle}>Tabungan & Giro</Text>
            </View>
            {savingsExpanded ? (
              <ChevronUp size={18} color={colors.textPrimary} />
            ) : (
              <ChevronDown size={18} color={colors.textPrimary} />
            )}
          </Pressable>

          {savingsExpanded ? (
            <View style={styles.listWrap}>
              {accounts.map((acc) => {
                const isSelected = acc.id === selectedAccountId;
                const isEmpty = acc.effectiveBalance <= 0;

                return (
                  <Pressable
                    key={acc.id}
                    disabled={isEmpty}
                    onPress={() => {
                      onSelect(acc);
                      onClose();
                    }}
                    style={({ pressed }) => [
                      styles.accountCard,
                      isSelected && styles.accountCardSelected,
                      isEmpty && styles.accountCardDisabled,
                      pressed && !isEmpty && styles.pressed,
                    ]}
                  >
                    <View style={styles.accountInfo}>
                      <Text
                        style={[
                          styles.productName,
                          isEmpty && styles.mutedText,
                        ]}
                      >
                        {acc.productName}
                      </Text>
                      <Text
                        style={[
                          styles.accountNumber,
                          isEmpty && styles.mutedText,
                        ]}
                      >
                        {acc.accountNumber}
                      </Text>
                      <Text style={styles.balanceLine}>
                        <Text
                          style={[
                            styles.balancePrefix,
                            isEmpty && styles.mutedText,
                          ]}
                        >
                          Saldo efektif:{'  '}
                        </Text>
                        <Text
                          style={[
                            styles.balanceAmount,
                            isEmpty && styles.mutedAmountText,
                          ]}
                        >
                          {formatIDR(acc.effectiveBalance)}
                        </Text>
                      </Text>
                    </View>

                    {isSelected ? (
                      <Check size={20} color={colors.brandTealPressed} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {/* Kartu Kredit Section */}
          <Pressable
            onPress={() => setCreditExpanded((prev) => !prev)}
            style={[styles.groupHeader, styles.creditHeader]}
          >
            <View style={styles.groupLeft}>
              <CreditCard size={18} color={colors.brandTealPressed} />
              <Text style={styles.groupTitle}>Kartu Kredit</Text>
            </View>
            {creditExpanded ? (
              <ChevronUp size={18} color={colors.textPrimary} />
            ) : (
              <ChevronDown size={18} color={colors.textPrimary} />
            )}
          </Pressable>

          {creditExpanded ? (
            <View style={[styles.accountCard, styles.accountCardDisabled]}>
              <View style={styles.accountInfo}>
                <Text style={[styles.productName, styles.mutedText]}>
                  BNI Visa Platinum
                </Text>
                <Text style={[styles.accountNumber, styles.mutedText]}>
                  4000 12** **** 9999
                </Text>
                <Text style={[styles.balancePrefix, styles.mutedText]}>
                  Tidak tersedia untuk jenis transaksi ini
                </Text>
              </View>
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </Modal>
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
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 21,
    marginBottom: spacing.xs,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  creditHeader: {
    marginTop: spacing.sm,
  },
  groupLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  groupTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  listWrap: {
    gap: spacing.md,
  },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  accountCardSelected: {
    backgroundColor: '#E9FBF7',
    borderColor: colors.brandTealPressed,
    borderWidth: 1.5,
  },
  accountCardDisabled: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
  },
  accountInfo: {
    flex: 1,
    gap: 4,
  },
  productName: {
    ...typography.body,
    color: colors.textPrimary,
  },
  accountNumber: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  balanceLine: {
    marginTop: 2,
  },
  balancePrefix: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  balanceAmount: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  mutedText: {
    color: colors.textMuted,
  },
  mutedAmountText: {
    color: colors.textMuted,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
