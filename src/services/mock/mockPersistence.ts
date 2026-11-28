import type { MockDbState } from './mockDb';

const MOCK_DB_STORAGE_KEY = 'wondr.mockDb.v2';

interface PersistedMockSlice {
  accounts: MockDbState['accounts'];
  ewallets: MockDbState['ewallets'];
  transactions: MockDbState['transactions'];
  recipients: MockDbState['recipients'];
  recurringSchedules: MockDbState['recurringSchedules'];
  splitBills: MockDbState['splitBills'];
  rpgProfile: MockDbState['rpgProfile'];
  privacySettings: MockDbState['privacySettings'];
  quests: MockDbState['quests'];
  badges: MockDbState['badges'];
  vouchers: MockDbState['vouchers'];
  recapSettings: MockDbState['recapSettings'];
}

interface AsyncStorageLike {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

function isReactNativeRuntime(): boolean {
  return typeof navigator !== 'undefined' && navigator.product === 'ReactNative';
}

async function getAsyncStorage(): Promise<AsyncStorageLike | null> {
  if (!isReactNativeRuntime()) {
    return null;
  }
  try {
    const mod = await import('@react-native-async-storage/async-storage');
    return mod.default as AsyncStorageLike;
  } catch {
    return null;
  }
}

export async function loadPersistedMockSlice(): Promise<Partial<PersistedMockSlice> | null> {
  const storage = await getAsyncStorage();
  if (!storage) return null;
  try {
    const raw = await storage.getItem(MOCK_DB_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<PersistedMockSlice>;
  } catch {
    return null;
  }
}

export async function savePersistedMockDb(db: MockDbState): Promise<void> {
  const storage = await getAsyncStorage();
  if (!storage) return;
  try {
    const slice: PersistedMockSlice = {
      accounts: db.accounts,
      ewallets: db.ewallets,
      transactions: db.transactions,
      recipients: db.recipients,
      recurringSchedules: db.recurringSchedules,
      splitBills: db.splitBills,
      rpgProfile: db.rpgProfile,
      privacySettings: db.privacySettings,
      quests: db.quests,
      badges: db.badges,
      vouchers: db.vouchers,
      recapSettings: db.recapSettings,
    };
    await storage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(slice));
  } catch {
    // Abaikan error penyimpanan agar mock runtime tetap lancar
  }
}

export async function clearPersistedMockDb(): Promise<void> {
  const storage = await getAsyncStorage();
  if (!storage) return;
  try {
    await storage.removeItem(MOCK_DB_STORAGE_KEY);
  } catch {
    // Abaikan error penghapusan
  }
}
