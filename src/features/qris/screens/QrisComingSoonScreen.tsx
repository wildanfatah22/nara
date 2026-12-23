import { useEffect } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { useUiStore } from '@/store/uiStore';

type Props = NativeStackScreenProps<RootStackParamList, 'QrisScanner' | 'QrisPayment'>;

/**
 * Stands in for the QRIS screens while `FEATURES.qris` is off. Every way in (dock, voucher,
 * NARA shortcut, widget deep link) lands here, shows the global "Segera Hadir" sheet and leaves.
 */
export function QrisComingSoonScreen({ navigation }: Props) {
  useEffect(() => {
    useUiStore.getState().openComingSoon('QRIS');
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('Dashboard');
  }, [navigation]);

  return null;
}
