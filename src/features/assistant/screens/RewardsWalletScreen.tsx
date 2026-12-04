import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Ticket } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { NaraMascot, PrimaryButton, SegmentedPillTabs, SkeletonShimmer } from '@/components';
import { useUiStore } from '@/store/uiStore';
import { colors, naraColors, radius, spacing, typography } from '@/theme';
import { formatIDR } from '@/utils/formatters';
import { BadgeIcon } from '../components/BadgeIcon';
import { QuestCard } from '../components/QuestCard';
import { useSahabatWondr } from '../hooks/useSahabatWondr';
import { getNaraReactionForScreen } from '../utils/naraStateMapper';

type Props = NativeStackScreenProps<RootStackParamList, 'RewardsWallet'>;

type RewardTab = 'QUESTS' | 'BADGES' | 'VOUCHERS';

const TAB_OPTIONS = [
  { key: 'QUESTS', label: 'Quest' },
  { key: 'BADGES', label: 'Badge' },
  { key: 'VOUCHERS', label: 'Voucher' },
] as const;

export function RewardsWalletScreen({ navigation }: Props) {
  const [activeTab, setActiveTab] = useState<RewardTab>('QUESTS');
  const setSelectedVoucherId = useUiStore((s) => s.setSelectedVoucherId);
  const {
    rewardsWallet,
    isRewardsLoading,
    isMutatingAction,
    acceptQuest,
    claimQuestReward,
  } = useSahabatWondr();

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
        <Text style={styles.headerTitle}>Quest &amp; Reward</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.tabsWrap}>
        <SegmentedPillTabs<RewardTab>
          options={TAB_OPTIONS}
          value={activeTab}
          onChange={setActiveTab}
          activeVariant="lime"
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isRewardsLoading || !rewardsWallet ? (
          <View style={styles.skeletonWrap}>
            <SkeletonShimmer height={160} borderRadius={radius.lg} />
            <SkeletonShimmer height={160} borderRadius={radius.lg} />
          </View>
        ) : activeTab === 'QUESTS' ? (
          <>
            <View style={styles.naraQuestBanner}>
              <NaraMascot
                variant="full"
                mood={getNaraReactionForScreen('rewards_celebrate').mood}
                pose={getNaraReactionForScreen('rewards_celebrate').pose}
                prop={getNaraReactionForScreen('rewards_celebrate').prop}
                size={96}
                backdrop="ivory"
                animated
                interactive
                accessibilityLabel="NARA merayakan progres Quest dan Reward"
              />
              <View style={styles.naraQuestTextWrap}>
                <Text style={styles.naraQuestTitle}>
                  {getNaraReactionForScreen('rewards_celebrate').captionHint}
                </Text>
                <Text style={styles.naraQuestSub}>
                  Selesaikan Misi Hemat &amp; Misi Harian untuk klaim Badge dan Voucher reward.
                </Text>
              </View>
            </View>
            {rewardsWallet.quests.map((q) => (
              <QuestCard
                key={q.id}
                quest={q}
                isBusy={isMutatingAction}
                onAccept={acceptQuest}
                onClaim={claimQuestReward}
              />
            ))}
          </>
        ) : activeTab === 'BADGES' ? (
          <>
            <PrimaryButton
              label="Atur & Pajang 3 Badge di Profil"
              variant="secondary"
              onPress={() => navigation.navigate('SahabatProfile')}
            />
            {rewardsWallet.badges.map((bdg) => (
              <View
                key={bdg.id}
                style={[styles.rewardCard, !bdg.unlocked && styles.lockedCard]}
              >
                <BadgeIcon
                  iconKey={bdg.iconKey}
                  tier={bdg.tier}
                  unlocked={bdg.unlocked}
                  size="md"
                />
                <View style={styles.rewardInfo}>
                  <Text style={styles.rewardTitle}>
                    {bdg.title} · {bdg.tier}
                  </Text>
                  <Text style={styles.rewardSub}>{bdg.description}</Text>
                  {bdg.unlocked && bdg.unlockedAtLabel ? (
                    <Text style={styles.unlockedDate}>
                      Terbuka · {bdg.unlockedAtLabel}
                    </Text>
                  ) : (
                    <Text style={styles.lockedText}>
                      Progres: {bdg.progressCurrent}/{bdg.progressTarget}
                    </Text>
                  )}
                </View>
              </View>
            ))}
          </>
        ) : (
          rewardsWallet.vouchers.map((v) => {
            const isAvailable = v.status === 'AVAILABLE';
            return (
              <View key={v.id} style={styles.voucherCard}>
                <View style={styles.voucherTop}>
                  <View style={styles.voucherIcon}>
                    <Ticket size={22} color={colors.brandOrangeDark} />
                  </View>
                  <View style={styles.rewardInfo}>
                    <Text style={styles.rewardTitle}>{v.title}</Text>
                    <Text style={styles.rewardSub}>{v.merchantScope}</Text>
                    <Text style={styles.voucherMeta}>
                      Potongan {formatIDR(v.discountAmount)} · {v.expiryLabel}
                    </Text>
                  </View>
                </View>

                <PrimaryButton
                  label={isAvailable ? 'Pakai Saat Bayar QRIS' : 'Sudah Digunakan'}
                  variant={isAvailable ? 'primary' : 'secondary'}
                  disabled={!isAvailable || isMutatingAction}
                  onPress={() => {
                    setSelectedVoucherId(v.id);
                    navigation.navigate('QrisPayment');
                  }}
                  style={styles.voucherBtn}
                />
              </View>
            );
          })
        )}
      </ScrollView>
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
  tabsWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.bgSecondary,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  skeletonWrap: {
    gap: spacing.md,
  },
  rewardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.lg,
  },
  lockedCard: {
    opacity: 0.7,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unlockedCircle: {
    backgroundColor: colors.tileLavender,
  },
  lockedCircle: {
    backgroundColor: colors.surfaceMuted,
  },
  rewardInfo: {
    flex: 1,
    gap: 2,
  },
  rewardTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  rewardSub: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  unlockedDate: {
    ...typography.micro,
    color: colors.incomeGreen,
    fontWeight: '700',
    marginTop: 2,
  },
  lockedText: {
    ...typography.micro,
    color: colors.textMuted,
    marginTop: 2,
  },
  voucherCard: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.lg,
    gap: spacing.md,
  },
  voucherTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  voucherIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.tileOrange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voucherMeta: {
    ...typography.micro,
    color: colors.brandOrangeDark,
    fontWeight: '700',
    marginTop: 2,
  },
  voucherBtn: {
    height: 42,
  },
  naraQuestBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: naraColors.ivorySand,
    padding: spacing.md,
  },
  naraQuestTextWrap: {
    flex: 1,
    gap: 3,
  },
  naraQuestTitle: {
    ...typography.bodyBold,
    color: naraColors.navy,
  },
  naraQuestSub: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.72,
  },
});
