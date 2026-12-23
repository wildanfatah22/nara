import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { PromoPlacement } from '@/services/api/types';
import {
  parseBannerDoc,
  parseMenuIconDoc,
  type BannerDoc,
  type BannerWrite,
  type MenuIconOverride,
} from '@/features/content/utils/remoteContent';
import {
  parseBranchDoc,
  type BranchLocation,
} from '@/features/location/utils/branchLocations';
import { firebaseAuth, firestore } from './firebaseApp';

const BANNERS = 'app_banners';
const MENU_ICONS = 'app_menu_icons';
const CONTENT_ADMINS = 'content_admins';
const BRANCH_LOCATIONS = 'branch_locations';

export interface BannerSnapshot {
  /** Valid banners for the placement, active or not. */
  banners: BannerDoc[];
  /** Documents in the collection for this placement, valid or not: 0 means "not set up yet". */
  documentCount: number;
}

/** Live banners for one placement. Returns the unsubscribe function: call it on cleanup. */
export function subscribeBanners(
  placement: PromoPlacement,
  onData: (snapshot: BannerSnapshot) => void,
  onError: (error: unknown) => void
): () => void {
  const bannersQuery = query(collection(firestore(), BANNERS), where('placement', '==', placement));
  return onSnapshot(
    bannersQuery,
    (snapshot) => {
      const banners = snapshot.docs
        .map((item) => parseBannerDoc(item.id, item.data()))
        .filter((item): item is BannerDoc => item !== null);
      onData({ banners, documentCount: snapshot.size });
    },
    onError
  );
}

/** Live menu icon overrides. Returns the unsubscribe function: call it on cleanup. */
export function subscribeMenuIcons(
  onData: (overrides: MenuIconOverride[]) => void,
  onError: (error: unknown) => void
): () => void {
  return onSnapshot(
    collection(firestore(), MENU_ICONS),
    (snapshot) => onData(snapshot.docs.map((item) => parseMenuIconDoc(item.id, item.data()))),
    onError
  );
}

/** Live, active BNI branch / ATM / Agen46 points. Returns the unsubscribe function. */
export function subscribeBranchLocations(
  onData: (locations: BranchLocation[]) => void,
  onError: (error: unknown) => void
): () => void {
  return onSnapshot(
    collection(firestore(), BRANCH_LOCATIONS),
    (snapshot) =>
      onData(
        snapshot.docs
          .map((item) => parseBranchDoc(item.id, item.data()))
          .filter((item): item is BranchLocation => item !== null)
      ),
    onError
  );
}

export async function createBanner(banner: BannerWrite): Promise<void> {
  await addDoc(collection(firestore(), BANNERS), {
    ...banner,
    // Server time, not the phone clock, which the user can change.
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateBanner(id: string, changes: Partial<BannerWrite>): Promise<void> {
  await updateDoc(doc(firestore(), BANNERS, id), { ...changes, updatedAt: serverTimestamp() });
}

export async function deleteBanner(id: string): Promise<void> {
  await deleteDoc(doc(firestore(), BANNERS, id));
}

/** Signs in, then keeps the session only when the account is listed in `content_admins`. */
export async function signInContentAdmin(email: string, password: string): Promise<string> {
  const auth = firebaseAuth();
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const adminDoc = await getDoc(doc(firestore(), CONTENT_ADMINS, credential.user.uid)).catch(
    () => null
  );
  if (!adminDoc?.exists()) {
    await signOut(auth);
    throw new ContentAdminError('not-admin');
  }
  return credential.user.email ?? email.trim();
}

export async function signOutContentAdmin(): Promise<void> {
  await signOut(firebaseAuth());
}

export class ContentAdminError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

const FIREBASE_MESSAGES: Record<string, string> = {
  'not-admin': 'Akun ini bukan admin konten.',
  'auth/invalid-credential': 'Email atau kata sandi salah.',
  'auth/invalid-email': 'Format email belum benar.',
  'auth/user-disabled': 'Akun admin ini dinonaktifkan.',
  'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.',
  'auth/network-request-failed': 'Tidak ada koneksi internet.',
  'permission-denied': 'Akun ini tidak punya izin mengubah konten.',
  unavailable: 'Server konten sedang tidak bisa dihubungi. Coba lagi nanti.',
};

/** Firebase and admin errors as Indonesian copy for toasts and forms. */
export function contentErrorMessage(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  if (typeof code === 'string' && FIREBASE_MESSAGES[code]) return FIREBASE_MESSAGES[code];
  return 'Konten belum bisa disimpan. Coba lagi.';
}
