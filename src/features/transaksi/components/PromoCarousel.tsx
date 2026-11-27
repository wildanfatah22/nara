import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import type { PromoItem } from '@/services/api/types';
import { colors, radius, spacing, typography } from '@/theme';

interface PromoCarouselProps {
  promos: PromoItem[];
  onPressPromo: (promo: PromoItem) => void;
}

const CARD_WIDTH = 276;
const CARD_GAP = spacing.md;

export function PromoCarousel({ promos, onPressPromo }: PromoCarouselProps) {
  const [activeIdx, setActiveIdx] = useState(0);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / (CARD_WIDTH + CARD_GAP));
    setActiveIdx(Math.max(0, Math.min(idx, Math.max(promos.length - 1, 0))));
  };

  return (
    <View style={styles.wrapper}>
      <FlatList
        data={promos}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_WIDTH + CARD_GAP}
        decelerationRate="fast"
        contentContainerStyle={styles.listContent}
        onMomentumScrollEnd={handleScrollEnd}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => onPressPromo(item)}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: item.bgColor || colors.bgPrimary },
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.left}>
              <View style={styles.datePill}>
                <Text style={styles.dateText}>{item.periodLabel}</Text>
              </View>
              <Text style={styles.title} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={styles.tag}>{item.tag}</Text>
            </View>
            <View style={styles.artBox}>
              <Text style={styles.artLabel}>{item.tag}</Text>
            </View>
          </Pressable>
        )}
      />

      {promos.length > 1 ? (
        <View style={styles.dotsRow}>
          {promos.map((p, idx) => (
            <View key={p.id} style={[styles.dot, idx === activeIdx && styles.dotActive]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.sm,
  },
  listContent: {
    gap: CARD_GAP,
  },
  card: {
    width: CARD_WIDTH,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  left: {
    flex: 1,
    gap: spacing.xs + 2,
  },
  datePill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.brandOrange,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  dateText: {
    ...typography.micro,
    color: colors.bgPrimary,
    fontWeight: '700',
  },
  title: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  tag: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  artBox: {
    width: 78,
    height: 82,
    borderRadius: radius.md,
    backgroundColor: colors.tileBlue,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xs,
  },
  artLabel: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.borderLight,
  },
  dotActive: {
    width: 12,
    backgroundColor: colors.textPrimary,
  },
  pressed: {
    opacity: 0.82,
  },
});
