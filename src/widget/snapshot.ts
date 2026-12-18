/**
 * What the home-screen widget may show, copied from the logged-in app. The widget runs without a
 * token, so it can only read this. Never put balances, account numbers or tokens in here.
 */
export interface WidgetSnapshot {
  firstName: string;
  accountLabel: string;
  prompts: string[];
}

const MAX_PROMPTS = 2;

interface SnapshotUser {
  displayName: string;
}

interface SnapshotAccount {
  productName: string;
  isPrimary: boolean;
}

export function buildWidgetSnapshot(
  user: SnapshotUser,
  accounts: readonly SnapshotAccount[],
  prompts: readonly string[]
): WidgetSnapshot {
  const account = accounts.find((item) => item.isPrimary) ?? accounts[0];
  return {
    firstName: user.displayName.trim().split(/\s+/)[0] ?? '',
    accountLabel: account?.productName ?? '',
    prompts: prompts.slice(0, MAX_PROMPTS),
  };
}

/** Returns null for missing or malformed data, so the widget shows its locked state. */
export function parseWidgetSnapshot(raw: string | null): WidgetSnapshot | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    const { firstName, accountLabel, prompts } = value as Record<string, unknown>;
    if (
      typeof firstName !== 'string' ||
      typeof accountLabel !== 'string' ||
      !Array.isArray(prompts) ||
      !prompts.every((prompt) => typeof prompt === 'string')
    ) {
      return null;
    }
    return { firstName, accountLabel, prompts: prompts.slice(0, MAX_PROMPTS) };
  } catch {
    return null;
  }
}
