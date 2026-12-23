// Seeds synthetic BNI branch / ATM / Agen46 points into Firestore `branch_locations`.
// Run (admin credentials typed at the prompt line, never saved):
//   NARA_ADMIN_EMAIL=you@example.com NARA_ADMIN_PASSWORD=... node --env-file=.env scripts/seed-branch-locations.mjs
// Fixed document IDs, so running it again only refreshes the same 10 points.
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getFirestore, serverTimestamp, writeBatch } from 'firebase/firestore';

const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
const authDomain = process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN;
const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
const appId = process.env.EXPO_PUBLIC_FIREBASE_APP_ID;
const adminEmail = process.env.NARA_ADMIN_EMAIL;
const adminPassword = process.env.NARA_ADMIN_PASSWORD;
if (!apiKey || !authDomain || !projectId || !appId || !adminEmail || !adminPassword) {
  console.error(
    'Isi EXPO_PUBLIC_FIREBASE_* (lewat --env-file=.env), NARA_ADMIN_EMAIL, dan NARA_ADMIN_PASSWORD.'
  );
  process.exit(1);
}

const app = initializeApp({ apiKey, authDomain, projectId, appId });

// Synthetic demo data: names and coordinates are approximate, not real BNI records.
const WEEKDAY = 'Senin-Jumat 08.00-15.00 WIB';
const LOCATIONS = [
  [
    'jkt-branch-thamrin',
    'BNI Kantor Cabang Thamrin',
    'BRANCH',
    'Jl. M.H. Thamrin, Jakarta Pusat',
    -6.1937,
    106.8228,
    WEEKDAY,
  ],
  [
    'jkt-branch-sudirman',
    'BNI Kantor Cabang Sudirman',
    'BRANCH',
    'Jl. Jend. Sudirman, Jakarta Pusat',
    -6.2088,
    106.8183,
    WEEKDAY,
  ],
  [
    'jkt-branch-kota',
    'BNI Kantor Cabang Kota',
    'BRANCH',
    'Jl. Lada, Jakarta Barat',
    -6.1352,
    106.8133,
    WEEKDAY,
  ],
  [
    'jkt-branch-kuningan',
    'BNI Kantor Cabang Kuningan',
    'BRANCH',
    'Jl. H.R. Rasuna Said, Jakarta Selatan',
    -6.2216,
    106.832,
    WEEKDAY,
  ],
  [
    'jkt-atm-monas',
    'ATM BNI Stasiun Gambir',
    'ATM',
    'Stasiun Gambir, Jakarta Pusat',
    -6.1766,
    106.8306,
    '24 jam',
  ],
  [
    'jkt-atm-gi',
    'ATM BNI Mal Bundaran HI',
    'ATM',
    'Jl. M.H. Thamrin, Jakarta Pusat',
    -6.1951,
    106.8209,
    '10.00-22.00 WIB',
  ],
  [
    'jkt-atm-senayan',
    'ATM BNI Senayan',
    'ATM',
    'Jl. Asia Afrika, Jakarta Pusat',
    -6.2241,
    106.8011,
    '24 jam',
  ],
  [
    'jkt-agen-tanahabang',
    'Agen46 Tanah Abang',
    'AGEN46',
    'Jl. Kebon Jati, Jakarta Pusat',
    -6.187,
    106.813,
    'Setiap hari 08.00-20.00 WIB',
  ],
  [
    'jkt-agen-cikini',
    'Agen46 Cikini',
    'AGEN46',
    'Jl. Cikini Raya, Jakarta Pusat',
    -6.1909,
    106.8396,
    'Setiap hari 07.00-21.00 WIB',
  ],
  [
    'jkt-agen-salemba',
    'Agen46 Salemba',
    'AGEN46',
    'Jl. Salemba Raya, Jakarta Pusat',
    -6.1952,
    106.8505,
    'Senin-Sabtu 08.00-18.00 WIB',
  ],
];

const auth = getAuth(app);
const db = getFirestore(app);
try {
  await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
  const batch = writeBatch(db);
  for (const [id, name, type, address, lat, lng, hours] of LOCATIONS) {
    batch.set(doc(db, 'branch_locations', id), {
      name,
      type,
      address,
      lat,
      lng,
      hours,
      active: true,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  console.log(`${LOCATIONS.length} lokasi tersimpan di branch_locations.`);
} catch (error) {
  console.error('Gagal mengisi data:', error?.code ?? error?.message ?? error);
  if (error?.code === 'permission-denied') {
    console.error(
      'Pastikan firestore.rules terbaru sudah di-publish dan akun ini ada di content_admins.'
    );
  }
  process.exitCode = 1;
} finally {
  await signOut(auth).catch(() => {});
  process.exit();
}
