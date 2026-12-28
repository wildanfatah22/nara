import React from 'react';
import {
  ArrowUpRight,
  Banknote,
  Car,
  CreditCard,
  HeartPulse,
  Receipt,
  ShoppingBag,
  Smartphone,
  Utensils,
  Wallet,
} from 'lucide-react-native';
import { colors } from '@/theme';

export function renderCategoryIcon(iconKey: string, size = 18, colorOverride?: string) {
  switch (iconKey) {
    case 'food':
      return <Utensils size={size} color={colorOverride ?? colors.warningAmber} />;
    case 'transport':
      return <Car size={size} color={colorOverride ?? colors.brandPurple} />;
    case 'topup':
      return <Smartphone size={size} color={colorOverride ?? colors.brandTealPressed} />;
    case 'shopping':
      return <ShoppingBag size={size} color={colorOverride ?? colors.categoryBlue} />;
    case 'health':
      return <HeartPulse size={size} color={colorOverride ?? colors.incomeGreen} />;
    case 'loan':
      return <CreditCard size={size} color={colorOverride ?? colors.categorySlate} />;
    case 'fee':
      return <Receipt size={size} color={colorOverride ?? colors.expenseCoral} />;
    case 'salary':
      return <Banknote size={size} color={colorOverride ?? colors.incomeGreen} />;
    case 'transfer_in':
      return <Wallet size={size} color={colorOverride ?? colors.brandTealPressed} />;
    case 'transfer_out':
    default:
      return <ArrowUpRight size={size} color={colorOverride ?? colors.brandOrangeDark} />;
  }
}
