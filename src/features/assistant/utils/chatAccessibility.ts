import type {
  AccountItem,
  AssistantPayload,
  AssistantRecipientCandidate,
  AssistantTopupBillOption,
  CategoryTransactionItem,
  SpendingAnomalyItem,
} from '@/services/api/types';
import { formatIDR, formatPercentage } from '@/utils/formatters';
import type { ChatMessageItem } from './chatMessages';

/**
 * Screen-reader text for the Sahabat Wondr chat. Amounts come straight from the backend payload
 * (formatted only); account numbers are read as their last 4 digits.
 */

function lastDigits(accountNumber: string): string {
  return accountNumber.replace(/\D/g, '').slice(-4);
}

export function describeChatMessage(item: ChatMessageItem): string {
  if (item.sender === 'ASSISTANT') return `NARA: ${item.text}`;
  if (item.isVoice) {
    const duration = item.voiceDurationSec ? `, ${item.voiceDurationSec} detik` : '';
    return `Pesan suara kamu${duration}: ${item.text}`;
  }
  return `Kamu: ${item.text}`;
}

/**
 * One-sentence summary of a draft card, read before its button. Returns null for cards whose
 * content is a list of separate buttons (each row gets its own label instead).
 */
export function describeAssistantCard(payload: AssistantPayload): string | null {
  if (!payload) return null;
  switch (payload.kind) {
    case 'TRANSFER_INTENT': {
      const { recipient } = payload.inquiry;
      return (
        `Draf transfer ke ${recipient.accountHolderName}, ${recipient.bankName} ` +
        `rekening berakhiran ${lastDigits(recipient.accountNumber)}. ` +
        `Nominal ${formatIDR(payload.amount)}, biaya admin ${formatIDR(payload.adminFee)}, ` +
        `total ${formatIDR(payload.amount + payload.adminFee)} ` +
        `dari ${payload.sourceAccount.productName}.`
      );
    }
    case 'TOPUP_BILL_INTENT': {
      const { option } = payload;
      const what = option.category === 'EWALLET' ? 'Draf top-up' : 'Draf pembayaran';
      return (
        `${what} ${option.providerName} untuk ${option.customerLabel}. ` +
        `Nominal ${formatIDR(payload.amount)}, biaya admin ${formatIDR(option.adminFee)}, ` +
        `total ${formatIDR(payload.amount + option.adminFee)} ` +
        `dari ${payload.sourceAccount.productName}.`
      );
    }
    case 'INSUFFICIENT_BALANCE':
      return (
        `Saldo tidak cukup. Dibutuhkan ${formatIDR(payload.requiredAmount)}, ` +
        `saldo ${payload.currentSource.productName} ${formatIDR(payload.availableBalance)}.`
      );
    case 'MUTATION_QUERY':
      return (
        `Total ${payload.categoryLabel} ${payload.periodLabel}: ${formatIDR(payload.totalAmount)} ` +
        `dari ${payload.transactionCount} transaksi.`
      );
    case 'SPENDING_ANOMALY':
      return (
        `Pengeluaran ${payload.periodLabel} naik ${formatPercentage(payload.overallIncreasePct)} ` +
        `dibanding ${payload.baselineLabel}.`
      );
    default:
      return null;
  }
}

export function describeRecipientCandidate(candidate: AssistantRecipientCandidate): string {
  return `Pilih ${candidate.accountHolderName}, ${candidate.bankName} rekening berakhiran ${candidate.last4Digits}`;
}

export function describeAlternativeSource(account: AccountItem): string {
  return `Pakai ${account.productName}, saldo ${formatIDR(account.effectiveBalance)}`;
}

export function describeTopupOption(option: AssistantTopupBillOption): string {
  const bill = option.billAmount ? `, tagihan ${formatIDR(option.billAmount)}` : '';
  return `Pilih ${option.customerLabel}, ${option.providerName}${bill}`;
}

export function describeMutationTransaction(tx: CategoryTransactionItem): string {
  return `${tx.subtitle}, ${tx.dateLabel}, ${formatIDR(tx.amount)}. Buka detail kategori`;
}

export function describeAnomaly(anomaly: SpendingAnomalyItem): string {
  return (
    `${anomaly.categoryName} naik ${formatPercentage(anomaly.increasePercentage)}: ` +
    `saat ini ${formatIDR(anomaly.currentAmount)}, rata-rata ${formatIDR(anomaly.baselineAverage)}. ` +
    `Buka detail kategori`
  );
}
