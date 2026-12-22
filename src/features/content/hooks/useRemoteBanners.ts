import { useEffect, useState } from 'react';
import type { PromoPlacement } from '@/services/api/types';
import { isFirebaseConfigured } from '@/services/firebase/firebaseApp';
import { subscribeBanners, type BannerSnapshot } from '@/services/firebase/contentRepository';

export type RemoteStatus = 'off' | 'loading' | 'ready' | 'error';

const EMPTY: BannerSnapshot = { banners: [], documentCount: 0 };

interface Result extends BannerSnapshot {
  placement: PromoPlacement;
  status: 'ready' | 'error';
}

/** Banners for one placement, live from Firestore; `off` when Firebase is not configured. */
export function useRemoteBanners(placement: PromoPlacement) {
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const unsubscribe = subscribeBanners(
      placement,
      (snapshot) => setResult({ placement, status: 'ready', ...snapshot }),
      () => setResult({ placement, status: 'error', ...EMPTY })
    );
    // Every onSnapshot must be closed, or each visit leaves another live listener behind.
    return () => unsubscribe();
  }, [placement]);

  // A result for another placement is stale: the new subscription has not answered yet.
  const current = result?.placement === placement ? result : null;
  const status: RemoteStatus = !isFirebaseConfigured ? 'off' : (current?.status ?? 'loading');
  return {
    status,
    banners: current?.banners ?? EMPTY.banners,
    documentCount: current?.documentCount ?? 0,
  };
}
