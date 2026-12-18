import type { TransactionStatusType } from '@/services/api/types';
import { colors } from '@/theme';

export function transactionStatusColor(status: TransactionStatusType): string {
  if (status === 'SUCCESS') return colors.incomeGreen;
  if (status === 'PENDING') return colors.warningAmber;
  return colors.expenseCoral;
}
