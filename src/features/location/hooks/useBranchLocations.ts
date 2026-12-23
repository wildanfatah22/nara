import { useEffect, useState } from 'react';
import { isFirebaseConfigured } from '@/services/firebase/firebaseApp';
import { subscribeBranchLocations } from '@/services/firebase/contentRepository';
import type { RemoteStatus } from '@/features/content/hooks/useRemoteBanners';
import type { BranchLocation } from '../utils/branchLocations';

interface Result {
  status: 'ready' | 'error';
  locations: BranchLocation[];
}

/** BNI locations, live from Firestore (`branch_locations`); `off` when Firebase is not set up. */
export function useBranchLocations() {
  const [result, setResult] = useState<Result | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const unsubscribe = subscribeBranchLocations(
      (locations) => setResult({ status: 'ready', locations }),
      () => setResult({ status: 'error', locations: [] })
    );
    // Every onSnapshot must be closed, or each visit leaves another live listener behind.
    return () => unsubscribe();
  }, [attempt]);

  const status: RemoteStatus = !isFirebaseConfigured ? 'off' : (result?.status ?? 'loading');
  const retry = () => {
    setResult(null);
    setAttempt((n) => n + 1);
  };
  return { status, locations: result?.locations ?? [], retry };
}
