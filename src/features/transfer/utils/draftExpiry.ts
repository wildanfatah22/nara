import type { TransferDraft } from '@/app/navigation/types';

/** QRIS has no server inquiry token; transfer, top-up and bill drafts die after INQUIRY_TTL_MS. */
export function isDraftExpired(draft: TransferDraft, now: number = Date.now()): boolean {
  if (draft.assistantContext?.kind === 'QRIS') return false;
  const expiresAt = Date.parse(draft.inquiry.expiresAt);
  return Number.isFinite(expiresAt) && now >= expiresAt;
}

/**
 * How many screens to pop so the user lands where a fresh inquiry gets made: the screen before
 * TransferConfirm, or one further when that is TransferDetail (it reuses the stale inquiry).
 */
export function restartPopCount(routeNames: string[], currentIndex: number): number {
  const confirmIndex = routeNames.lastIndexOf('TransferConfirm', currentIndex);
  if (confirmIndex <= 0) return 1;
  const target =
    routeNames[confirmIndex - 1] === 'TransferDetail' && confirmIndex > 1
      ? confirmIndex - 2
      : confirmIndex - 1;
  return currentIndex - target;
}
