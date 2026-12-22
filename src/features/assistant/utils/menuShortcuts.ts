import type { AssistantNavigationShortcut } from '@/services/api/types';

/** Screen a NAVIGATION shortcut id opens. Ids mirror AssistantMenuShortcutEnum on nara-services. */
export type MenuShortcutTarget =
  | { route: 'AllAccounts'; params: { initialTab: 'SAVINGS' | 'CREDIT_CARD' } }
  | {
      route:
        | 'Portfolio'
        | 'PensionDetail'
        | 'TransactionHistory'
        | 'RecapSettings'
        | 'RekapDetail'
        | 'QrisScanner'
        | 'NewRecipient'
        | 'TransferHub'
        | 'RewardsWallet'
        | 'WondrWrapped'
        | 'SahabatProfile';
      params?: undefined;
    };

export const MENU_SHORTCUT_TARGETS: Record<string, MenuShortcutTarget> = {
  CREDIT_CARD: { route: 'AllAccounts', params: { initialTab: 'CREDIT_CARD' } },
  ACCOUNTS: { route: 'AllAccounts', params: { initialTab: 'SAVINGS' } },
  PORTFOLIO: { route: 'Portfolio' },
  PENSION: { route: 'PensionDetail' },
  TRANSACTION_HISTORY: { route: 'TransactionHistory' },
  RECAP_SETTINGS: { route: 'RecapSettings' },
  FINANCIAL_RECAP: { route: 'RekapDetail' },
  QRIS: { route: 'QrisScanner' },
  NEW_RECIPIENT: { route: 'NewRecipient' },
  RECIPIENTS: { route: 'TransferHub' },
  REWARDS: { route: 'RewardsWallet' },
  WRAPPED: { route: 'WondrWrapped' },
  PROFILE: { route: 'SahabatProfile' },
};

/** Unknown ids (e.g. a newer backend) are dropped so the chat never shows a dead button. */
export function resolveShortcutTarget(id: string): MenuShortcutTarget | null {
  return Object.hasOwn(MENU_SHORTCUT_TARGETS, id) ? MENU_SHORTCUT_TARGETS[id] : null;
}

interface MenuEntry {
  id: string;
  label: string;
  available: boolean;
  pattern: RegExp;
}

// Same keywords as AssistantMenuShortcutEnum; used by the mock engine so both modes agree.
function entry(id: string, label: string, available: boolean, keywords: string): MenuEntry {
  return { id, label, available, pattern: new RegExp(`\\b(?:${keywords})(?:ku|mu|nya)?\\b`, 'i') };
}

const MENU_CATALOG: readonly MenuEntry[] = [
  entry('CREDIT_CARD', 'Kartu Kredit', true, 'kartu\\s*kredit|credit\\s*card|limit\\s+kartu|tagihan\\s+kartu'),
  entry(
    'ACCOUNTS',
    'Rekening Saya',
    true,
    'rekening\\s*(?:saya|aku|ku)|(?:daftar|semua)\\s+rekening|(?:cek|lihat|sisa)\\s+saldo|saldo\\s*(?:saya|aku|ku)|tabungan|giro'
  ),
  entry('PORTFOLIO', 'Portofolio', true, 'portofolio|portfolio|total\\s+aset|aset\\s*(?:saya|aku|ku)|pinjaman'),
  entry('PENSION', 'Dana Pensiun', true, 'pensiun|dplk'),
  entry(
    'TRANSACTION_HISTORY',
    'Riwayat Transaksi',
    true,
    'riwayat|histori|history|bukti\\s+(?:transfer|transaksi|bayar|pembayaran)|struk|resi'
  ),
  entry('RECAP_SETTINGS', 'Pengaturan Rekap', true, '(?:atur|pengaturan|setting|ubah)\\s+rekap'),
  entry('FINANCIAL_RECAP', 'Rekap Keuangan', true, 'rekap|laporan\\s+keuangan|ringkasan\\s+(?:keuangan|bulanan)'),
  entry('QRIS', 'Scan QRIS', true, 'qris|scan\\s+qr|qr\\s*code|bayar\\s+(?:pakai|pake|via|lewat)\\s+qr'),
  entry(
    'NEW_RECIPIENT',
    'Tambah Penerima',
    true,
    'tambah\\s+(?:penerima|kontak|rekening\\s+tujuan)|(?:penerima|rekening\\s+tujuan)\\s+baru'
  ),
  entry('RECIPIENTS', 'Daftar Penerima', true, 'daftar\\s+(?:penerima|kontak)|(?:penerima|kontak)\\s+tersimpan'),
  entry('REWARDS', 'Rewards & Poin', true, 'poin|point|voucher|reward|rewards|hadiah'),
  entry('WRAPPED', 'wondr Wrapped', true, 'wrapped|rangkuman\\s+tahun(?:an)?|kilas\\s+balik'),
  entry('PROFILE', 'Profil Sahabat', true, 'profil|profile|level|lencana|badge|xp'),
  entry('TAPCASH', 'TapCash', false, 'tap\\s*cash'),
  entry(
    'BILL_PAYMENT',
    'Bayar & Beli',
    false,
    'bayar\\s+tagihan|tagihan\\s+(?:listrik|air|pln|pdam|bpjs|internet|wifi)|token\\s+(?:listrik|pln)|pulsa|paket\\s+data|bpjs|pdam|pln'
  ),
  entry('VIRTUAL_ACCOUNT', 'Virtual Account', false, 'virtual\\s+account|va'),
  entry('INTERNATIONAL_TRANSFER', 'Transfer Luar Negeri', false, 'luar\\s+negeri|internasional|international|swift'),
  entry('LIFESTYLE', 'Lifestyle', false, 'lifestyle|tiket|hotel|bioskop'),
];

export interface MenuShortcutReply {
  replyText: string;
  shortcuts: AssistantNavigationShortcut[];
}

/** A backend/matched menu reply has at most this many buttons; more means the full list. */
export const MENU_SHORTCUT_REPLY_LIMIT = 3;

// "menu", "lihat menu", "ada menu apa aja?"; not "menu kartu kredit di mana" (that one is matched).
const MENU_LIST_REQUEST =
  /^\s*(?:(?:lihat|tampilkan|buka|daftar|semua|ada)\s+)?(?:semua\s+)?menu(?:\s+(?:apa\s+(?:aja|saja)|lengkap|nara|wondr))?(?:\s+(?:dong|ya))?\s*[?!.]*\s*$/i;

export function isMenuListRequest(text: string): boolean {
  return MENU_LIST_REQUEST.test(text);
}

/** Every menu that opens a real screen, in catalog order ("coming soon" ones left out). */
export function allMenuShortcuts(): AssistantNavigationShortcut[] {
  return MENU_CATALOG.filter((menu) => menu.available).map(({ id, label }) => ({ id, label }));
}

/** Mirrors the backend reply: up to 3 buttons, plus an honest note for "coming soon" menus. */
export function matchMenuShortcutReply(message: string): MenuShortcutReply | null {
  const matches = MENU_CATALOG.filter((menu) => menu.pattern.test(message));
  if (matches.length === 0) return null;

  const shortcuts = matches
    .filter((menu) => menu.available)
    .slice(0, MENU_SHORTCUT_REPLY_LIMIT)
    .map(({ id, label }) => ({ id, label }));
  const unavailable = matches.filter((menu) => !menu.available).map((menu) => menu.label);

  const parts: string[] = [];
  if (shortcuts.length > 0) parts.push('Ini menu yang kamu cari. Tekan tombolnya untuk langsung membuka.');
  if (unavailable.length > 0) {
    parts.push(`Fitur ${unavailable.join(', ')} belum tersedia di aplikasi ini.`);
    if (shortcuts.length === 0) {
      parts.push(
        'Untuk sekarang aku bisa bantu transfer, isi e-wallet, cek mutasi, atau carikan menu lain seperti Riwayat Transaksi dan Kartu Kredit.'
      );
    }
  }
  return { replyText: parts.join(' '), shortcuts };
}
