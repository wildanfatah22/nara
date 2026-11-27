import type {
  AccountItem,
  BankItem,
  EwalletSummaryItem,
  FinancialRecapCategory,
  GrowthOverviewData,
  InsightHighlightData,
  PromoItem,
  RecipientItem,
  TransferReceiptData,
  UserProfile,
} from '@/services/api/types';
import { colors } from '@/theme';

export const DEMO_PIN = '123456';
export const MAX_SAVED_RECIPIENTS = 250;

export interface MockInquiryRecord {
  inquiryToken: string;
  expiresAt: number;
  used: boolean;
  recipient: {
    accountHolderName: string;
    bankCode: string;
    bankName: string;
    accountNumber: string;
    initials: string;
  };
}

export interface MockDbState {
  user: UserProfile;
  accounts: AccountItem[];
  preloginPromos: PromoItem[];
  dashboardPromos: PromoItem[];
  ewallets: EwalletSummaryItem[];
  insightHighlight: InsightHighlightData;
  totalIncome: number;
  totalExpense: number;
  expenseCategories: FinancialRecapCategory[];
  incomeCategories: FinancialRecapCategory[];
  growth: GrowthOverviewData;
  banks: BankItem[];
  recipients: RecipientItem[];
  inquiries: Map<string, MockInquiryRecord>;
  idempotencyCache: Map<string, TransferReceiptData>;
  failedPinAttempts: number;
  pinLockedUntil: number | null;
}

export function createInitialMockDb(): MockDbState {
  return {
    user: {
      id: 'usr_01',
      fullName: 'Wildan Fatahillah Akbar',
      displayName: 'Wildan',
      initials: 'W',
      poin: 1250,
    },
    accounts: [
      {
        id: 'acc_01',
        productName: 'TAPLUS PEGAWAI BNI',
        accountNumber: '2108565954',
        maskedAccountNumber: '******954',
        isPrimary: true,
        currency: 'IDR',
        effectiveBalance: 4040760,
        cardTheme: 'orange',
      },
    ],
    preloginPromos: [
      {
        id: 'prm_pre_01',
        periodLabel: '25 Nov - 10 Jan',
        title: 'Selalu Ada Cara Baru Rayain Akhir Tahunmu',
        subtitle: 'QRIS & Kartu BNI',
        tag: 'Promo',
        imageUrl: null,
        bgColor: colors.tileLime,
      },
      {
        id: 'prm_pre_02',
        periodLabel: '1 Des - 31 Des',
        title: 'Cashback QRIS hingga Rp50.000',
        subtitle: 'Merchant Pilihan',
        tag: 'QRIS',
        imageUrl: null,
        bgColor: colors.tileMint,
      },
    ],
    dashboardPromos: [
      {
        id: 'prm_dash_01',
        periodLabel: '6 Nov - 2 Des',
        title: 'Beli ST017 Cashback s.d Rp15 Juta',
        subtitle: 'Investasi aman dijamin negara',
        tag: 'ST017',
        imageUrl: null,
        bgColor: colors.bgSecondary,
      },
      {
        id: 'prm_dash_02',
        periodLabel: '30 Sep - 31 Des',
        title: 'Joumpa Airport VIP Service',
        subtitle: 'Nikmati layanan bandara eksklusif',
        tag: 'Lifestyle',
        imageUrl: null,
        bgColor: colors.tileLavender,
      },
    ],
    ewallets: [
      {
        providerCode: 'GOPAY',
        providerName: 'GoPay',
        isLinked: true,
        balance: 63002,
      },
      {
        providerCode: 'LINKAJA',
        providerName: 'LinkAja!',
        isLinked: false,
        balance: null,
      },
    ],
    insightHighlight: {
      id: 'ins_life_goals_01',
      publishedDate: '18 Nov 2026',
      title: 'Banyak yang udah mulai nabung di Life Goals loh!',
      shortDescription: 'Mulai nabung otomatis di Life Goals, bunga hingga 2,70%.',
      fullContent:
        'Dengan nabung rutin di Life Goals, kamu bisa pastiin keuanganmu teralokasi dengan baik. Selangkah lebih dekat untuk jadiin maumu!\n\nMulai nabung otomatis di Life Goals, bunga hingga 2,70%.',
      imageUrl: null,
      ctaLabel: 'Buat Life Goals',
      ctaTarget: 'GROWTH_LIFE_GOALS',
      userFeedback: null,
    },
    totalIncome: 8298000,
    totalExpense: 12891277,
    expenseCategories: [
      {
        code: 'OUTGOING_TRANSFER',
        name: 'Uang keluar',
        amount: 11039027,
        percentage: 85.6,
        iconKey: 'transfer_out',
      },
      {
        code: 'FOOD_BEVERAGE',
        name: 'Makanan & minuman',
        amount: 993550,
        percentage: 7.7,
        iconKey: 'food',
      },
      {
        code: 'TRANSPORT',
        name: 'Transportasi',
        amount: 400000,
        percentage: 3.1,
        iconKey: 'transport',
      },
    ],
    incomeCategories: [
      {
        code: 'SALARY',
        name: 'Gaji & tunjangan',
        amount: 7500000,
        percentage: 90.4,
        iconKey: 'income',
      },
      {
        code: 'INCOMING_TRANSFER',
        name: 'Uang masuk',
        amount: 798000,
        percentage: 9.6,
        iconKey: 'transfer_in',
      },
    ],
    growth: {
      portfolio: {
        categoryName: 'Dana Pensiun',
        totalValue: 509582,
        growthAmount: 1982,
        growthPercentage: 0.39,
      },
      products: [
        {
          code: 'LIFE_GOALS',
          eyebrow: 'Nabung otomatis',
          name: 'Life Goals',
          badge: 'Cashback',
          description: 'Capai impianmu dengan diproteksi asuransi.',
          isAvailable: false,
          unavailableTitle: 'Life Goals lagi tidak tersedia',
          unavailableMessage:
            'Kamu bisa kembali setelah jam 02.00 WIB untuk mengakses fitur Life Goals.',
        },
        {
          code: 'DEPOSITO',
          eyebrow: 'Bunga menarik',
          name: 'Deposito',
          badge: null,
          description: 'Banyak opsi mata uang, bunga sampai 4% p.a.',
          isAvailable: false,
          unavailableTitle: 'Deposito lagi tidak tersedia',
          unavailableMessage:
            'Kamu bisa kembali lagi setelah 02.00 WIB untuk buka atau cairin Deposito.',
        },
        {
          code: 'REKSA_DANA',
          eyebrow: 'Banyak pilihan',
          name: 'Reksa Dana',
          badge: null,
          description: 'Dikelola oleh profesional, mulai dari Rp10.000.',
          isAvailable: true,
          unavailableTitle: null,
          unavailableMessage: null,
        },
        {
          code: 'OBLIGASI_SUKUK',
          eyebrow: 'Dijamin negara',
          name: 'Obligasi/Sukuk',
          badge: null,
          description: 'Untuk passive income, mulai dari Rp1.000.000.',
          isAvailable: true,
          unavailableTitle: null,
          unavailableMessage: null,
        },
        {
          code: 'EMAS',
          eyebrow: 'Jaga nilai asetmu',
          name: 'Emas',
          partnerName: 'Pegadaian',
          badge: null,
          description: 'Lindungi asetmu dengan investasi emas terpercaya.',
          isAvailable: true,
          unavailableTitle: null,
          unavailableMessage: null,
        },
      ],
    },
    banks: [
      {
        bankCode: '009',
        bankName: 'BANK NEGARA INDONESIA',
        shortName: 'BNI',
        supportsBiFast: true,
      },
      {
        bankCode: '022',
        bankName: 'CIMB NIAGA',
        shortName: 'CIMB NIAGA',
        supportsBiFast: true,
      },
      {
        bankCode: '014',
        bankName: 'BANK CENTRAL ASIA',
        shortName: 'BCA',
        supportsBiFast: true,
      },
      {
        bankCode: '008',
        bankName: 'BANK MANDIRI',
        shortName: 'MANDIRI',
        supportsBiFast: true,
      },
      {
        bankCode: '002',
        bankName: 'BANK RAKYAT INDONESIA',
        shortName: 'BRI',
        supportsBiFast: true,
      },
    ],
    recipients: [
      {
        id: 'rcp_01',
        aliasName: 'WILDAN FATAHILLAH AKBAR',
        accountHolderName: 'WILDAN FATAHILLAH AKBAR',
        initials: 'WA',
        bankCode: '022',
        bankName: 'CIMB NIAGA',
        accountNumber: '763870991000',
        isSaved: false,
        isFavorite: false,
        lastTransferredAt: '2026-11-26T22:45:00+07:00',
      },
      {
        id: 'rcp_02',
        aliasName: 'ARYA DUL FITRA ASHARI',
        accountHolderName: 'ARYA DUL FITRA ASHARI',
        initials: 'AA',
        bankCode: '009',
        bankName: 'BNI',
        accountNumber: '2108600300',
        isSaved: false,
        isFavorite: false,
        lastTransferredAt: '2026-11-25T16:10:00+07:00',
      },
      {
        id: 'rcp_03',
        aliasName: 'JASMINE ADZRA FAKHIRAH',
        accountHolderName: 'JASMINE ADZRA FAKHIRAH',
        initials: 'JF',
        bankCode: '009',
        bankName: 'BNI',
        accountNumber: '2108565647',
        isSaved: false,
        isFavorite: false,
        lastTransferredAt: '2026-11-24T11:20:00+07:00',
      },
      {
        id: 'rcp_04',
        aliasName: 'NANDISYA FAIZ EFFENDI',
        accountHolderName: 'NANDISYA FAIZ EFFENDI',
        initials: 'NE',
        bankCode: '009',
        bankName: 'BNI',
        accountNumber: '2108565829',
        isSaved: false,
        isFavorite: false,
        lastTransferredAt: '2026-11-22T09:05:00+07:00',
      },
      {
        id: 'rcp_05',
        aliasName: 'KENNETH CHRISTOPHER PRASETYA',
        accountHolderName: 'KENNETH CHRISTOPHER PRASETYA',
        initials: 'KP',
        bankCode: '009',
        bankName: 'BNI',
        accountNumber: '2108565727',
        isSaved: false,
        isFavorite: false,
        lastTransferredAt: '2026-11-20T19:40:00+07:00',
      },
    ],
    inquiries: new Map(),
    idempotencyCache: new Map(),
    failedPinAttempts: 0,
    pinLockedUntil: null,
  };
}
