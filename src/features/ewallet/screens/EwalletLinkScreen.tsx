import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Smartphone } from 'lucide-react-native';
import { useQuery } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { PrimaryButton, ScreenHeader, TextField } from '@/components';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';
import { colors, radius, spacing, typography } from '@/theme';
import { EWALLET_PHONE_PATTERN, phoneOnFile } from '@/utils/ewalletLink';
import { providerAccent } from '../utils/providerAccent';

type Props = NativeStackScreenProps<RootStackParamList, 'EwalletLink'>;

/** Step 1 of linking: show the number on file and collect the user's agreement. */
export function EwalletLinkScreen({ navigation, route }: Props) {
  const { providerCode, providerName } = route.params;
  const insets = useSafeAreaInsets();
  const [agreed, setAgreed] = useState(false);
  const [typedPhone, setTypedPhone] = useState('');

  const { data: ewallets, isPending } = useQuery({
    queryKey: queryKeys.ewalletSummary,
    queryFn: () => apiService.getEwalletSummaries(),
  });
  const wallet = ewallets?.find((w) => w.providerCode.toUpperCase() === providerCode.toUpperCase());
  const name = wallet?.providerName ?? providerName ?? providerCode;
  const phone = phoneOnFile(ewallets, providerCode);
  // No number anywhere on the account: the user types the one registered at the provider.
  const needsPhoneInput = !isPending && !phone;
  const typedValid = EWALLET_PHONE_PATTERN.test(typedPhone);
  const accent = providerAccent(providerCode);

  const terms = [
    `Saldo ${name} kamu tampil di Beranda wondr.`,
    `Top-up ke ${name} memakai rekening BNI kamu dan selalu minta konfirmasi PIN.`,
    `Sambungan bisa kamu putus kapan saja dari aplikasi ${name}.`,
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title={`Sambungkan ${name}`} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.phoneBlock}>
          <View style={[styles.logo, { backgroundColor: accent }]}>
            <Smartphone size={22} color={colors.bgPrimary} strokeWidth={2.4} />
          </View>
          <Text style={styles.caption}>Nomor {name} yang akan disambungkan</Text>
          {needsPhoneInput ? null : <Text style={styles.phone}>{phone ?? ' '}</Text>}
          <Text style={styles.helper}>
            {needsPhoneInput
              ? `Belum ada nomor HP di akun wondr kamu. Masukkan nomor yang terdaftar di ${name}.`
              : 'Diambil dari nomor HP yang terdaftar di akun wondr kamu.'}
          </Text>
        </View>

        {needsPhoneInput ? (
          <TextField
            label="Nomor HP"
            placeholder="08xxxxxxxxxx"
            value={typedPhone}
            onChangeText={(text) => setTypedPhone(text.replace(/\D/g, '').slice(0, 13))}
            keyboardType="phone-pad"
            maxLength={13}
            errorText={
              typedPhone.length >= 10 && !typedValid
                ? 'Nomor HP diawali 08 dan berisi 10-13 angka.'
                : null
            }
          />
        ) : null}

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Yang terjadi setelah tersambung</Text>
          {terms.map((term) => (
            <View key={term} style={styles.termRow}>
              <View style={styles.termDot} />
              <Text style={styles.termText}>{term}</Text>
            </View>
          ))}
        </View>

        <Pressable
          onPress={() => setAgreed((prev) => !prev)}
          style={styles.agreeRow}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreed }}
        >
          <View style={[styles.checkbox, agreed && styles.checkboxOn]}>
            {agreed ? <Check size={14} color={colors.bgPrimary} strokeWidth={3} /> : null}
          </View>
          <Text style={styles.agreeText}>
            Saya setuju dengan Syarat & Ketentuan sambungan {name} di wondr by BNI.
          </Text>
        </Pressable>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <PrimaryButton
          label={`Lanjut ke ${name}`}
          disabled={!agreed || (needsPhoneInput ? !typedValid : !phone)}
          onPress={() =>
            navigation.navigate('EwalletVerify', {
              providerCode,
              providerName: name,
              phoneNumber: needsPhoneInput ? typedPhone : undefined,
            })
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },
  phoneBlock: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.md,
  },
  logo: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  phone: {
    ...typography.displayAmount,
    color: colors.textPrimary,
    letterSpacing: 1,
  },
  helper: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  panel: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  panelTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  termRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  termDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.tealInk,
    marginTop: 8,
  },
  termText: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  agreeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxOn: {
    backgroundColor: colors.tealInk,
  },
  agreeText: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.bgPrimary,
  },
});
