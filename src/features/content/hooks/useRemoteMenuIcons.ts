import { useEffect, useState } from 'react';
import { isFirebaseConfigured } from '@/services/firebase/firebaseApp';
import { subscribeMenuIcons } from '@/services/firebase/contentRepository';
import type { MenuIconOverride } from '../utils/remoteContent';

/** Menu icon overrides, live from Firestore; empty (local icons) when off or failing. */
export function useRemoteMenuIcons(): MenuIconOverride[] {
  const [overrides, setOverrides] = useState<MenuIconOverride[]>([]);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const unsubscribe = subscribeMenuIcons(setOverrides, () => setOverrides([]));
    return () => unsubscribe();
  }, []);

  return overrides;
}
