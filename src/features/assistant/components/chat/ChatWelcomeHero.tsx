import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NaraMascot } from '@/components';
import { colors, naraColors, radius, spacing, typography } from '@/theme';

/** List header: NARA introduces itself at the top of the chat. */
export const ChatWelcomeHero = memo(function ChatWelcomeHero() {
  return (
    <View style={styles.card}>
      <NaraMascot
        variant="full"
        mood="happy"
        pose="waving"
        size={96}
        backdrop="ivory"
        animated
        interactive
        accessibilityLabel="Maskot NARA interaktif di chat"
      />
      <View style={styles.textWrap}>
        <Text style={styles.title}>Halo, aku NARA!</Text>
        <Text style={styles.sub}>
          Teman perjalanan keuanganmu. Ketik atau ucapkan perintah, lalu konfirmasi aman dengan
          PIN.
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.bgPrimary,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: naraColors.ivorySand,
  },
  textWrap: {
    flex: 1,
    gap: 3,
  },
  title: {
    ...typography.h3,
    color: naraColors.navy,
  },
  sub: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },
});
