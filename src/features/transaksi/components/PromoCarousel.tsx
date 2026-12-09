import React, { useState } from 'react';
import {
  Dimensions,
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

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = Math.min(Math.round(SCREEN_WIDTH * 0.73), 300);
const CARD_HEIGHT = 150;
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
        style={styles.bleed}
        contentContainerStyle={styles.listContent}
        onMomentumScrollEnd={handleScrollEnd}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => onPressPromo(item)}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: item.bgColor || colors.promoLime },
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={item.title}
          >
            <View style={styles.artArea}>
              <Text style={styles.artLabel} numberOfLines={3}>
                {item.tag}
              </Text>
            </View>
            <View style={styles.left}>
              <View style={styles.datePill}>
                <Text style={styles.dateText}>{item.periodLabel}</Text>
              </View>
              <Text style={styles.title} numberOfLines={3}>
                {item.title}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {item.subtitle}
              </Text>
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
    gap: spacing.lg,
  },
  bleed: {
    marginHorizontal: -spacing.lg,
  },
  listContent: {
    gap: CARD_GAP,
    paddingHorizontal: spacing.lg,
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: radius.sm,
    overflow: 'hidden',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  artArea: {
    position: 'absolute',
    top: -30,
    bottom: -30,
    right: -20,
    width: CARD_WIDTH * 0.5,
    borderTopLeftRadius: CARD_HEIGHT,
    borderBottomLeftRadius: CARD_HEIGHT,
    backgroundColor: colors.promoArtTeal,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: spacing.xl,
    paddingRight: spacing.xxl + 4,
  },
  artLabel: {
    ...typography.h3,
    color: colors.bgPrimary,
    fontWeight: '800',
    textAlign: 'center',
  },
  left: {
    width: CARD_WIDTH * 0.52,
    gap: spacing.sm,
  },
  datePill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(28, 29, 33, 0.08)',
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  dateText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '800',
    lineHeight: 20,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 7,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.dotInactive,
  },
  dotActive: {
    backgroundColor: colors.textPrimary,
  },
  pressed: {
    opacity: 0.85,
  },
});
