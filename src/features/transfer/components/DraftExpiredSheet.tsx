import React from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/app/navigation/types';
import { MaintenanceBottomSheet } from '@/components';
import { restartPopCount } from '../utils/draftExpiry';

interface DraftExpiredSheetProps {
  visible: boolean;
  onDismiss: () => void;
}

/** Shown before the PIN is sent when the 5-minute inquiry has run out. */
export function DraftExpiredSheet({ visible, onDismiss }: DraftExpiredSheetProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const handleRestart = () => {
    onDismiss();
    const { routes, index } = navigation.getState();
    navigation.pop(
      restartPopCount(
        routes.map((r) => r.name),
        index
      )
    );
  };

  return (
    <MaintenanceBottomSheet
      visible={visible}
      title="Sesi konfirmasi habis"
      message="Detail transaksi ini sudah lewat 5 menit, jadi perlu disiapkan ulang. Saldo kamu belum terpotong."
      buttonLabel="Ulangi transaksi"
      onClose={handleRestart}
    />
  );
}
