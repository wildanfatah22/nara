import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Check,
  Flame,
  Plus,
  ShieldCheck,
  Trophy,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { BottomSheetModal, NaraMascot, PrimaryButton, SkeletonShimmer } from '@/components';
import type { BadgeCategory, BadgeItem, BadgeTier } from '@/services/api/types';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { colors, naraColors, radius, spacing, typography } from '@/theme';
import { formatPeriodMonthYear } from '@/utils/periodUtils';
import { BadgeIcon } from '../components/BadgeIcon';
import { useSahabatWondr } from '../hooks/useSahabatWondr';
import { resolveRpgPropByLevel } from '../utils/naraCompanionHelpers';
import { getNaraReactionForScreen } from '../utils/naraStateMapper';

type Props = NativeStackScreenProps<RootStackParamList, 'SahabatProfile'>;
type CategoryFilter = 'ALL' | BadgeCategory;

const CATEGORY_FILTERS: { key: CategoryFilter; label: string }[] = [
  { key: 'ALL', label: 'Semua' },
  { key: 'HEMAT', label: 'Hemat' },
  { key: 'DISIPLIN', label: 'Disiplin' },
  { key: 'GROWTH', label: 'Growth' },
  { key: 'SOSIAL', label: 'Sosial' },
];

const TIER_LABEL: Record<BadgeTier, string> = {
  BRONZE: 'Perunggu',
  SILVER: 'Perak',
  GOLD: 'Emas',
};

export function SahabatProfileScreen({ navigation }: Props) {
  const user = useAuthStore((s) => s.user);
  const selectedPeriod = useUiStore((s) => s.selectedInsightPeriod);
  const {
    rewardsWallet,
    isRewardsLoading,
    isMutatingAction,
    updatePinnedBadges,
  } = useSahabatWondr();

  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');

  const profile = rewardsWallet?.profile;
  const badges = useMemo(() => rewardsWallet?.badges ?? [], [rewardsWallet?.badges]);
  const unlockedBadges = useMemo(
    () => badges.filter((b) => b.unlocked),
    [badges]
  );

  const pinnedSlots = useMemo<(BadgeItem | null)[]>(() => {
    const ids = profile?.pinnedBadgeIds ?? [];
    return [0, 1, 2].map((idx) => {
      const id = ids[idx];
      return id ? badges.find((b) => b.id === id) ?? null : null;
    });
  }, [badges, profile?.pinnedBadgeIds]);

  const filteredBadges = useMemo(
    () =>
      categoryFilter === 'ALL'
        ? badges
        : badges.filter((b) => b.category === categoryFilter),
    [badges, categoryFilter]
  );

  const xpRatio = profile
    ? Math.min(1, profile.xp / Math.max(1, profile.nextLevelXp))
    : 0;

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
      {/* AppBar */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            accessibilityLabel="Kembali"
          >
            <ArrowLeft size={22} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.headerTitle}>Profil Sahabat</Text>
        </View>

        <Pressable
          onPress={() => navigation.navigate('RewardsWallet')}
          style={({ pressed }) => [styles.walletBtn, pressed && styles.pressed]}
        >
          <Trophy size={15} color={colors.brandOrangeDark} />
          <Text style={styles.walletBtnText}>Quest & Voucher</Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isRewardsLoading || !profile ? (
          <View style={styles.skeletonWrap}>
            <SkeletonShimmer height={175} borderRadius={radius.lg} />
            <SkeletonShimmer height={125} borderRadius={radius.lg} />
          </View>
        ) : (
          <>
            {/* RPG Character Sheet Card */}
            <View style={styles.heroCard}>
              <View style={styles.heroTopRow}>
                <View style={styles.avatarRing}>
                  <View style={styles.avatarInner}>
                    <Text style={styles.avatarInitials}>
                      {user?.initials ?? 'NP'}
                    </Text>
                  </View>
                  <View style={styles.levelBadge}>
                    <Text style={styles.levelBadgeText}>Lv.{profile.level}</Text>
                  </View>
                </View>

                <View style={styles.heroIdentity}>
                  <Text style={styles.userName}>{user?.fullName ?? '-'}</Text>
                  <View style={styles.classPill}>
                    <NaraMascot variant="head" size={20} backdrop="ivory" />
                    <Text style={styles.classTitle}>{profile.financialClass.title}</Text>
                  </View>
                  <Text style={styles.classDesc}>{profile.financialClass.description}</Text>
                </View>
              </View>

              {/* XP Progress Bar */}
              <View style={styles.xpWrap}>
                <View style={styles.xpLabelRow}>
                  <Text style={styles.xpText}>
                    XP Kebiasaan Sehat: {profile.xp} / {profile.nextLevelXp} XP
                  </Text>
                  <View style={styles.streakChip}>
                    <Flame size={13} color={colors.brandOrangeDark} />
                    <Text style={styles.streakText}>{profile.streakDays} hari streak</Text>
                  </View>
                </View>

                <View style={styles.xpTrack}>
                  <View
                    style={[
                      styles.xpFill,
                      { width: `${Math.max(8, Math.round(xpRatio * 100))}%` },
                    ]}
                  />
                </View>

                <View style={styles.healthyNoteRow}>
                  <ShieldCheck size={14} color={colors.incomeGreen} />
                  <Text style={styles.healthyNoteText}>
                    XP naik dari Quest hemat, Split Bill, Jadwal Rutin & Voucher (bukan boros)
                  </Text>
                </View>

                <View style={styles.naraCompanionRow}>
                  <NaraMascot
                    variant="full"
                    mood={getNaraReactionForScreen('profile_rpg').mood}
                    pose={getNaraReactionForScreen('profile_rpg').pose}
                    prop={resolveRpgPropByLevel(profile.level)}
                    size={96}
                    backdrop="ivory"
                    animated
                    interactive
                    accessibilityLabel="Karakter NARA interaktif di Profil RPG"
                  />
                  <View style={styles.naraCompanionTextWrap}>
                    <Text style={styles.naraCompanionTitle}>Pendamping Perjalanan RPG</Text>
                    <Text style={styles.naraCompanionSub}>
                      {getNaraReactionForScreen('profile_rpg').captionHint} bersama NARA!
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* 3-Slot Pinned Showcase */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Rak Pajangan Badge (3 Slot)</Text>
                  <Text style={styles.sectionSub}>
                    Ketuk slot untuk mengganti badge yang tampil di beranda
                  </Text>
                </View>
              </View>

              <View style={styles.slotsRow}>
                {pinnedSlots.map((badge, idx) => (
                  <Pressable
                    key={`slot-${idx}`}
                    onPress={() => setActiveSlotIdx(idx)}
                    disabled={isMutatingAction}
                    style={({ pressed }) => [styles.slotBox, pressed && styles.pressed]}
                  >
                    {badge ? (
                      <>
                        <BadgeIcon
                          iconKey={badge.iconKey}
                          tier={badge.tier}
                          unlocked
                          size="lg"
                        />
                        <Text style={styles.slotBadgeTitle} numberOfLines={2}>
                          {badge.title}
                        </Text>
                        <Text style={styles.slotTier}>{TIER_LABEL[badge.tier]}</Text>
                      </>
                    ) : (
                      <>
                        <View style={styles.emptySlotCircle}>
                          <Plus size={20} color={colors.textMuted} />
                        </View>
                        <Text style={styles.emptySlotLabel}>Pilih Badge</Text>
                      </>
                    )}
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Badge Collection with Category Filter & Locked Silhouettes */}
            <View style={styles.collectionSection}>
              <View style={styles.collectionHeader}>
                <Text style={styles.sectionTitle}>
                  Koleksi Pencapaian ({unlockedBadges.length}/{badges.length})
                </Text>
              </View>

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
                      style={[
                        styles.filterChip,
                        selected && styles.filterChipActive,
                      ]}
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
                              {TIER_LABEL[bdg.tier]}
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
                            Terbuka · {bdg.unlockedAtLabel}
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
              label={`Buka wondr Wrapped · ${formatPeriodMonthYear(selectedPeriod)}`}
              onPress={() => navigation.navigate('WondrWrapped')}
            />

            <PrimaryButton
              label="AI Privacy Vault (Kontrol UU PDP)"
              variant="secondary"
              onPress={() => navigation.navigate('PrivacyVault')}
            />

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

      {/* Slot Badge Picker Modal */}
      <BottomSheetModal
        visible={activeSlotIdx !== null}
        onClose={() => setActiveSlotIdx(null)}
        sheetStyle={styles.modalSheet}
        extraBottomPadding={0}
      >
        <View style={styles.modalHandle} />
        <Text style={styles.modalTitle}>
          Pilih Badge untuk Slot {(activeSlotIdx ?? 0) + 1}
        </Text>

        <ScrollView contentContainerStyle={styles.modalList}>
          {activeSlotIdx !== null && pinnedSlots[activeSlotIdx] ? (
            <Pressable
              onPress={() => handleAssignSlot(activeSlotIdx, null)}
              style={styles.pickerRow}
            >
              <Text style={styles.clearSlotText}>Kosongkan Slot Ini</Text>
            </Pressable>
          ) : null}

          {unlockedBadges.map((bdg) => {
            const isSelectedInSlot =
              activeSlotIdx !== null && pinnedSlots[activeSlotIdx]?.id === bdg.id;
            return (
              <Pressable
                key={bdg.id}
                onPress={() =>
                  activeSlotIdx !== null && handleAssignSlot(activeSlotIdx, bdg.id)
                }
                style={styles.pickerRow}
              >
                <BadgeIcon
                  iconKey={bdg.iconKey}
                  tier={bdg.tier}
                  unlocked
                  size="md"
                />
                <View style={styles.pickerInfo}>
                  <Text style={styles.badgeTitle}>{bdg.title}</Text>
                  <Text style={styles.badgeDesc} numberOfLines={1}>
                    {TIER_LABEL[bdg.tier]} · {bdg.description}
                  </Text>
                </View>
                {isSelectedInSlot ? (
                  <Check size={18} color={colors.brandTealPressed} />
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </BottomSheetModal>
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
  heroCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: colors.bgPrimary,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.md,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2.5,
    borderColor: colors.brandTeal,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.infoMint,
    position: 'relative',
  },
  avatarInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  levelBadge: {
    position: 'absolute',
    bottom: -6,
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: radius.pill,
    backgroundColor: colors.brandLime,
    borderWidth: 1,
    borderColor: colors.bgPrimary,
  },
  levelBadgeText: {
    ...typography.micro,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  heroIdentity: {
    flex: 1,
    gap: 4,
  },
  userName: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  classPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.brandLime,
  },
  classTitle: {
    ...typography.micro,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  classDesc: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  xpWrap: {
    gap: spacing.xs + 2,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.bgSecondary,
  },
  xpLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  xpText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  streakChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.tileOrange,
  },
  streakText: {
    ...typography.micro,
    color: colors.brandOrangeDark,
    fontWeight: '700',
  },
  xpTrack: {
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    borderRadius: 4.5,
    backgroundColor: colors.brandTealPressed,
  },
  healthyNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  healthyNoteText: {
    ...typography.micro,
    color: colors.textSecondary,
    flex: 1,
  },
  sectionCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: colors.bgPrimary,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  sectionSub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  slotsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  slotBox: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgSecondary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs + 2,
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 118,
    justifyContent: 'center',
  },
  slotBadgeTitle: {
    ...typography.micro,
    color: colors.textPrimary,
    fontWeight: '700',
    textAlign: 'center',
  },
  slotTier: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  emptySlotCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySlotLabel: {
    ...typography.micro,
    color: colors.textMuted,
  },
  collectionSection: {
    gap: spacing.md,
  },
  collectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  modalSheet: {
    maxHeight: '68%',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  modalHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderLight,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  modalList: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.bgSecondary,
  },
  pickerInfo: {
    flex: 1,
    gap: 2,
  },
  clearSlotText: {
    ...typography.bodyMedium,
    color: colors.expenseCoral,
  },
  naraCompanionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xs,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: naraColors.ivory,
    borderWidth: 1,
    borderColor: naraColors.ivorySand,
  },
  naraCompanionTextWrap: {
    flex: 1,
    gap: 2,
  },
  naraCompanionTitle: {
    ...typography.captionMedium,
    color: naraColors.navy,
    fontWeight: '700',
  },
  naraCompanionSub: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  pressed: {
    opacity: 0.78,
  },
});
