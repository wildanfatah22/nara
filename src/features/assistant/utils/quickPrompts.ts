import type { EwalletSummaryItem, RecipientItem } from '@/services/api/types';
import type { AssistantCapabilities } from './assistantCapabilities';

const MAX_TRANSFER_PROMPTS = 2;
/** Example amounts only; the real amount always comes from the user's message and the backend. */
const TRANSFER_EXAMPLE_AMOUNTS = ['200rb', '500rb'] as const;
const TOPUP_EXAMPLE_AMOUNT = '100rb';

/** Shows that NARA can also point to a menu the user cannot find. */
const MENU_FINDER_PROMPT = 'Kartu kreditku di mana?';

const INSIGHT_PROMPTS = [
  'Kenapa pengeluaran bulan ini bengkak?',
  'Bulan ini habis berapa buat makan?',
  'Cek progres quest aku',
  'Apa itu BNI Taplus Muda?',
] as const;

/** Ready-made commands that name the user's own contacts and e-wallets. */
export interface AssistantSuggestions {
  transferPrompts: string[];
  topupPrompt: string | null;
}

function firstName(alias: string): string {
  return alias.trim().split(/\s+/)[0] ?? '';
}

/**
 * Picks up to two distinct recipients (recent transfers first, then saved ones) and the
 * first linked e-wallet. No contacts/e-wallets means no transfer/top-up prompts: made-up names
 * would not resolve on the backend.
 */
export function buildAssistantSuggestions(
  recentRecipients: readonly RecipientItem[],
  savedRecipients: readonly RecipientItem[],
  ewallets: readonly EwalletSummaryItem[]
): AssistantSuggestions {
  const names: string[] = [];
  for (const recipient of [...recentRecipients, ...savedRecipients]) {
    const name = firstName(recipient.aliasName);
    if (name && !names.some((n) => n.toLowerCase() === name.toLowerCase())) {
      names.push(name);
    }
    if (names.length === MAX_TRANSFER_PROMPTS) break;
  }

  const wallet = ewallets.find((item) => item.isLinked) ?? ewallets[0];

  return {
    transferPrompts: names.map(
      (name, index) => `Transfer ke ${name} ${TRANSFER_EXAMPLE_AMOUNTS[index]}`
    ),
    topupPrompt: wallet ? `Isi ${wallet.providerName} ${TOPUP_EXAMPLE_AMOUNT}` : null,
  };
}

/** Quick prompts above the composer, limited to what this mode supports. */
export function buildQuickPrompts(
  suggestions: AssistantSuggestions,
  capabilities: AssistantCapabilities
): string[] {
  const prompts = [...suggestions.transferPrompts];
  if (suggestions.topupPrompt) prompts.push(suggestions.topupPrompt);
  if (capabilities.billPayment) prompts.push('Bayar listrik rumah');
  if (capabilities.splitBill) {
    prompts.push('Split bill Resto Menteng ke Siti dan Dewi sama rata');
  }
  if (capabilities.recurringSchedules) {
    prompts.push('Jadwalin transfer uang kos 1,5jt ke Dewi tiap tanggal 1');
  }
  prompts.push(...INSIGHT_PROMPTS, MENU_FINDER_PROMPT);
  return prompts;
}
