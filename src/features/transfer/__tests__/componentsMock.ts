import React from 'react';
import { Pressable, Text, View } from 'react-native';

/**
 * Stand-in for the `@/components` barrel: the full barrel pulls in Reanimated 4, whose native
 * worklets cannot start under Jest. Only the parts the transaction screens use are re-exported.
 */
export { CustomNumpad } from '@/components/molecules/CustomNumpad';
export { ScreenHeader } from '@/components/molecules/ScreenHeader';
export { PrimaryButton } from '@/components/atoms/PrimaryButton';
export { MaintenanceBottomSheet } from '@/components/organisms/MaintenanceBottomSheet';
export const BrandedLoader = () => null;
export { BottomSheetModal } from '@/components/atoms/BottomSheetModal';
export { SheetHandle } from '@/components/atoms/SheetHandle';
export { TextField } from '@/components/atoms/TextField';
export const NaraMascot = () => null;
export { SegmentedPillTabs } from '@/components/molecules/SegmentedPillTabs';
export { QueryErrorState } from '@/components/molecules/QueryErrorState';
export { SettingToggleRow } from '@/components/molecules/SettingToggleRow';
export const SkeletonShimmer = () => React.createElement(View, { testID: 'skeleton' });

/** The real slider needs Reanimated + gesture handler; a press stands in for the slide. */
export function SlideToConfirm({
  label,
  onConfirm,
  disabled = false,
}: {
  label: string;
  onConfirm: () => void;
  disabled?: boolean;
}) {
  return React.createElement(
    Pressable,
    { onPress: onConfirm, disabled, accessibilityState: { disabled } },
    React.createElement(Text, null, label)
  );
}

export function SourceAccountPickerModal({
  visible,
  accounts,
  onSelect,
}: {
  visible: boolean;
  accounts: { id: string; productName: string }[];
  onSelect: (account: never) => void;
}) {
  if (!visible) return null;
  return React.createElement(
    View,
    null,
    accounts.map((account) =>
      React.createElement(
        Pressable,
        { key: account.id, onPress: () => onSelect(account as never) },
        React.createElement(Text, null, `Pilih ${account.productName}`)
      )
    )
  );
}
