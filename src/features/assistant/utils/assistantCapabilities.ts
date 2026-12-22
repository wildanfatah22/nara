/**
 * Assistant features that only some modes can complete end to end.
 *
 * The mock engine implements everything. nara-services (live mode) answers split-bill and
 * recurring requests with a "not available yet" reply, returns 503 for receipt scanning, and
 * only supports e-wallet top-ups (no bill payment). Entry points for unsupported features are
 * hidden so users don't tap into dead ends.
 */
export interface AssistantCapabilities {
  splitBill: boolean;
  recurringSchedules: boolean;
  receiptScan: boolean;
  billPayment: boolean;
}

export function resolveAssistantCapabilities(useMockApi: boolean): AssistantCapabilities {
  return {
    splitBill: useMockApi,
    recurringSchedules: useMockApi,
    receiptScan: useMockApi,
    billPayment: useMockApi,
  };
}

/** NARA's first message, listing only what this mode can actually do. */
export function buildWelcomeText(capabilities: AssistantCapabilities): string {
  const skills = ['transfer', 'isi e-wallet'];
  if (capabilities.billPayment) skills.push('bayar tagihan');
  if (capabilities.splitBill) skills.push('split bill');
  if (capabilities.recurringSchedules) skills.push('jadwal rutin');
  skills.push('cek pengeluaran borosmu');

  const list = `${skills.slice(0, -1).join(', ')}, atau ${skills[skills.length - 1]}`;
  return (
    `Halo, aku NARA. Aku bisa bantu ${list}. Bingung cari menu? Ketik "menu", atau tanya langsung, misalnya "kartu kreditku di mana?". ` +
    'Uang baru berpindah setelah kamu cek dan masukkan PIN.'
  );
}
