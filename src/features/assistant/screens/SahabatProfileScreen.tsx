import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Trophy } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { PrimaryButton, QueryErrorState, ScreenHeader, SkeletonShimmer } from '@/components';
import { FEATURES } from '@/config/features';
import type { BadgeCategory, BadgeItem } from '@/services/api/types';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatPeriodMonthYear } from '@/utils/periodUtils';
import { BADGE_TIER_LABEL, BadgeIcon } from '../components/BadgeIcon';
import { BadgeShowcaseCard } from '../components/profile/BadgeShowcaseCard';
import { BadgeSlotPickerSheet } from '../components/profile/BadgeSlotPickerSheet';
import { RpgHeroCard } from '../components/profile/RpgHeroCard';
import { useRewardsActions, useRewardsWallet } from '../hooks/useRewards';

type Props = NativeStackScreenProps<RootStackParamList, 'SahabatProfile'>;
type CategoryFilter = 'ALL' | BadgeCategory;

const CATEGORY_FILTERS: { key: CategoryFilter; label: string }[] = [
  { key: 'ALL', label: 'Semua' },
  { key: 'HEMAT', label: 'Hemat' },
  { key: 'DISIPLIN', label: 'Disiplin' },
  { key: 'GROWTH', label: 'Growth' },
  { key: 'SOSIAL', label: 'Sosial' },
];

export function SahabatProfileScreen({ navigation }: Props) {
  const user = useAuthStore((s) => s.user);
  const selectedPeriod = useUiStore((s) => s.selectedInsightPeriod);
  const {
    data: rewardsWallet,
    isLoading: isRewardsLoading,
    isError: isRewardsError,
    isFetching: isRewardsFetching,
    refetch: refetchRewards,
  } = useRewardsWallet();
  const { updatePinnedBadges, isBadgeUpdatePending } = useRewardsActions();

  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');

  const profile = rewardsWallet?.profile;
  const badges = useMemo(() => rewardsWallet?.badges ?? [], [rewardsWallet?.badges]);
  const unlockedBadges = useMemo(() => badges.filter((b) => b.unlocked), [badges]);

  const pinnedSlots = useMemo<(BadgeItem | null)[]>(() => {
    const ids = profile?.pinnedBadgeIds ?? [];
    return [0, 1, 2].map((idx) => {
      const id = ids[idx];
      return id ? badges.find((b) => b.id === id) ?? null : null;
    });
  }, [badges, profile?.pinnedBadgeIds]);

  const filteredBadges = useMemo(
    () =>
      categoryFilter === 'ALL' ? badges : badges.filter((b) => b.category === categoryFilter),
    [badges, categoryFilter]
  );

  const handleAssignSlot = (slotIdx: number, badgeId: string | null) => {
    if (!profile) return;
    const currentIds = [
      pinnedSlots[0]?.id ?? null,
      pinnedSlots[1]?.id ?? null,
      pinnedSlots[2]?.id ?? null,
    ];

    if (badgeId === null) {
      currentIds[slotIdx] = null;
    } else {
      const existingIdx = currentIds.indexOf(badgeId);
      if (existingIdx !== -1 && existingIdx !== slotIdx) {
        currentIds[existingIdx] = currentIds[slotIdx];
      }
      currentIds[slotIdx] = badgeId;
    }

    const compactIds = currentIds.filter((id): id is string => Boolean(id));
    updatePinnedBadges(compactIds);
    setActiveSlotIdx(null);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader
        title="Profil Sahabat"
        align="start"
        right={
          <Pressable
            onPress={() => navigation.navigate('RewardsWallet')}
            style={({ pressed }) => [styles.walletBtn, pressed && styles.pressed]}
          >
            <Trophy size={15} color={colors.brandOrangeDark} />
            <Text style={styles.walletBtnText}>Quest & Voucher</Text>
          </Pressable>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isRewardsError && !rewardsWallet ? (
          <QueryErrorState
            subject="profil Sahabat"
            onRetry={() => void refetchRewards()}
            isRetrying={isRewardsFetching}
          />
        ) : isRewardsLoading || !profile ? (
          <View style={styles.skeletonWrap}>
            <SkeletonShimmer height={175} borderRadius={radius.lg} />
            <SkeletonShimmer height={125} borderRadius={radius.lg} />
          </View>
        ) : (
          <>
            <RpgHeroCard
              profile={profile}
              fullName={user?.fullName ?? '-'}
              initials={user?.initials ?? 'NP'}
            />

            <BadgeShowcaseCard
              pinnedSlots={pinnedSlots}
              disabled={isBadgeUpdatePending}
              onSelectSlot={setActiveSlotIdx}
            />

            <View style={styles.collectionSection}>
              <Text style={styles.sectionTitle}>
                Koleksi Pencapaian ({unlockedBadges.length}/{badges.length})
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterRow}
              >
                {CATEGORY_FILTERS.map((cat) => {
                  const selected = categoryFilter === cat.key;
                  return (
                    <Pressable
                      key={cat.key}
                      onPress={() => setCategoryFilter(cat.key)}
                      style={[styles.filterChip, selected && styles.filterChipActive]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          selected && styles.filterChipTextActive,
                        ]}
                      >
                        {cat.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.badgeList}>
                {filteredBadges.map((bdg) => {
                  const isPinned = profile.pinnedBadgeIds.includes(bdg.id);
                  const ratio = Math.min(
                    1,
                    bdg.progressCurrent / Math.max(1, bdg.progressTarget)
                  );
                  return (
                    <View
                      key={bdg.id}
                      style={[styles.badgeRowCard, !bdg.unlocked && styles.badgeLocked]}
                    >
                      <BadgeIcon
                        iconKey={bdg.iconKey}
                        tier={bdg.tier}
                        unlocked={bdg.unlocked}
                        size="md"
                      />

                      <View style={styles.badgeInfo}>
                        <View style={styles.badgeTitleRow}>
                          <Text style={styles.badgeTitle}>{bdg.title}</Text>
                          <View style={styles.tierPill}>
                            <Text style={styles.tierPillText}>
                              {BADGE_TIER_LABEL[bdg.tier]}
                            </Text>
                          </View>
                          {isPinned ? (
                            <View style={styles.pinnedPill}>
                              <Text style={styles.pinnedPillText}>Dipajang</Text>
                            </View>
                          ) : null}
                        </View>

                        <Text style={styles.badgeDesc}>{bdg.description}</Text>

                        {bdg.unlocked ? (
                          <Text style={styles.unlockedMeta}>
                            Didapat {bdg.unlockedAtLabel}
                          </Text>
                        ) : (
                          <View style={styles.progressWrap}>
                            <View style={styles.progressTrack}>
                              <View
                                style={[
                                  styles.progressFill,
                                  { width: `${Math.round(ratio * 100)}%` },
                                ]}
                              />
                            </View>
                            <Text style={styles.progressLabel}>
                              {bdg.progressCurrent}/{bdg.progressTarget}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            <PrimaryButton
              label={`Buka wondr Wrapped ${formatPeriodMonthYear(selectedPeriod)}`}
              onPress={() => navigation.navigate('WondrWrapped')}
            />

            {FEATURES.privacyVault ? (
              <PrimaryButton
                label="AI Privacy Vault (Kontrol UU PDP)"
                variant="secondary"
                onPress={() => navigation.navigate('PrivacyVault')}
              />
            ) : null}

            <PrimaryButton
              label="Cari Quest Baru di Sahabat Wondr"
              variant="secondary"
              onPress={() =>
                navigation.navigate('SahabatWondr', {
                  initialPrompt: 'Cek progres quest aku',
                })
              }
            />
          </>
        )}
      </ScrollView>

      <BadgeSlotPickerSheet
        activeSlotIdx={activeSlotIdx}
        currentSlotBadge={activeSlotIdx !== null ? pinnedSlots[activeSlotIdx] ?? null : null}
        unlockedBadges={unlockedBadges}
        onAssign={handleAssignSlot}
        onClose={() => setActiveSlotIdx(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  walletBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.tileOrange,
  },
  walletBtnText: {
    ...typography.captionMedium,
    color: colors.brandOrangeDark,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.bgSecondary,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  skeletonWrap: {
    gap: spacing.md,
  },
  sectionTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  collectionSection: {
    gap: spacing.md,
  },
  filterRow: {
    gap: spacing.xs + 2,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  filterChipActive: {
    backgroundColor: colors.brandLime,
    borderColor: colors.brandLime,
  },
  filterChipText: {
    ...typography.captionMedium,
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
  badgeList: {
    gap: spacing.sm,
  },
  badgeRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.bgPrimary,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  badgeLocked: {
    opacity: 0.72,
    backgroundColor: colors.bgSecondary,
  },
  badgeInfo: {
    flex: 1,
    gap: 4,
  },
  badgeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  badgeTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  tierPill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  tierPillText: {
    ...typography.micro,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  pinnedPill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.pill,
    backgroundColor: colors.infoMint,
  },
  pinnedPillText: {
    ...typography.micro,
    color: colors.brandTealPressed,
    fontWeight: '700',
  },
  badgeDesc: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  unlockedMeta: {
    ...typography.micro,
    color: colors.incomeGreen,
    fontWeight: '600',
  },
  progressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 2,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: colors.brandTealPressed,
  },
  progressLabel: {
    ...typography.micro,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
