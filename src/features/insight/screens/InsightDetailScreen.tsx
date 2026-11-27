import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, PiggyBank, ThumbsDown, ThumbsUp } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { BrandedLoader, PrimaryButton } from '@/components';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import {
  useInsightFeedbackMutation,
  useInsightHighlight,
} from '../hooks/useInsightData';

type Props = NativeStackScreenProps<RootStackParamList, 'InsightDetail'>;

export function InsightDetailScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const setActiveDashboardTab = useUiStore((s) => s.setActiveDashboardTab);
  const showToast = useUiStore((s) => s.showToast);

  const { data: highlight, isLoading } = useInsightHighlight();
  const feedbackMutation = useInsightFeedbackMutation();

  const handleFeedback = (feedback: 'LIKE' | 'DISLIKE') => {
    if (!highlight) return;
    feedbackMutation.mutate(
      { id: highlight.id, feedback },
      {
        onSuccess: () => {
          showToast(
            feedback === 'LIKE' ? 'Terima kasih! Insight disukai.' : 'Masukanmu sudah dicatat.'
          );
        },
      }
    );
  };

  const handleBuatLifeGoals = () => {
    setActiveDashboardTab('growth');
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* AppBar */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          accessibilityLabel="Kembali"
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Insight buat kamu</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) + 90 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Banner */}
        <View style={styles.heroBanner}>
          <View style={styles.heroBadge}>
            <PiggyBank size={44} color={colors.brandOrangeDark} />
          </View>
          <Text style={styles.heroCaption}>Life Goals · Bunga s.d. 2,70%</Text>
        </View>

        {highlight ? (
          <View style={styles.articleBody}>
            <Text style={styles.articleTitle}>{highlight.title}</Text>
            <Text style={styles.articleText}>{highlight.fullContent}</Text>
          </View>
        ) : null}

        {/* Feedback */}
        <View style={styles.feedbackSection}>
          <Text style={styles.feedbackPrompt}>Suka dengan Insight ini?</Text>
          <View style={styles.feedbackRow}>
            <Pressable
              onPress={() => handleFeedback('DISLIKE')}
              style={({ pressed }) => [
                styles.feedbackCard,
                highlight?.userFeedback === 'DISLIKE' && styles.feedbackSelected,
                pressed && styles.pressed,
              ]}
            >
              <ThumbsDown size={22} color={colors.textPrimary} />
              <Text style={styles.feedbackLabel}>Kurang Suka</Text>
            </Pressable>

            <Pressable
              onPress={() => handleFeedback('LIKE')}
              style={({ pressed }) => [
                styles.feedbackCard,
                highlight?.userFeedback === 'LIKE' && styles.feedbackSelected,
                pressed && styles.pressed,
              ]}
            >
              <ThumbsUp size={22} color={colors.textPrimary} />
              <Text style={styles.feedbackLabel}>Suka!</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom CTA */}
      <View
        style={[
          styles.stickyFooter,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) },
        ]}
      >
        <PrimaryButton
          label={highlight?.ctaLabel ?? 'Buat Life Goals'}
          onPress={handleBuatLifeGoals}
        />
      </View>

      <BrandedLoader visible={isLoading} variant="light" />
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
    backgroundColor: colors.infoMint,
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
  scrollContent: {
    gap: spacing.xl,
  },
  heroBanner: {
    backgroundColor: colors.infoMint,
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  heroBadge: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.tileLime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCaption: {
    ...typography.captionMedium,
    color: colors.textSecondary,
  },
  articleBody: {
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  articleTitle: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  articleText: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  feedbackSection: {
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  feedbackPrompt: {
    ...typography.body,
    color: colors.textSecondary,
  },
  feedbackRow: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  feedbackCard: {
    width: 112,
    paddingVertical: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    gap: spacing.sm,
  },
  feedbackSelected: {
    borderColor: colors.brandTeal,
    backgroundColor: colors.infoMint,
  },
  feedbackLabel: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bgPrimary,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  pressed: {
    opacity: 0.75,
  },
});
