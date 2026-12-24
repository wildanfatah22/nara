# NARA (*Sahabat Wondr*) — Mobile App (React Native / Expo)

Aplikasi mobile **NARA (*Sahabat Wondr*)** berbasis **React Native + TypeScript (Expo SDK 58)** untuk Action Learning Project (ALP — Checkpoint 4).

> Backend REST API: [`nara-services`](https://github.com/dwiraamadhan/nara-services) (Spring Boot + Oracle 23ai). Web admin: [`alp-nara-web-app`](https://github.com/Nara-ALP/alp-nara-web-app). Kontrak API: [API_CONTRACT.md](https://github.com/dwiraamadhan/nara-services/blob/main/docs/API_CONTRACT.md).

---

## Pengumpulan & Demo

| Item | Tautan |
|---|---|
| Source code | [github.com/wildanfatah22/nara](https://github.com/wildanfatah22/nara) |
| APK Android | [drive.google.com/file/d/1nstAaZlsfrCQl00VLitkgZ3qtsx0AYfX/view?usp=sharing](https://drive.google.com/file/d/1nstAaZlsfrCQl00VLitkgZ3qtsx0AYfX/view?usp=sharing) |
| Video demo (4 menit 38 detik) | [drive.google.com/file/d/1A5iuzvTfdIISFcb-106PIRKPbd8J34IO/view?usp=sharing](https://drive.google.com/file/d/1A5iuzvTfdIISFcb-106PIRKPbd8J34IO/view?usp=sharing) |
| Backend REST API | [github.com/dwiraamadhan/nara-services](https://github.com/dwiraamadhan/nara-services) |
| Web admin | [github.com/Nara-ALP/alp-nara-web-app](https://github.com/Nara-ALP/alp-nara-web-app) |
| Login demo | `nara.demo@example.com`, PIN `123456` |

### Pemenuhan kriteria Checkpoint 4

| Kriteria | Di aplikasi ini |
|---|---|
| Layar utama dan navigasi | React Navigation v7 native stack ([`src/app/navigation/RootNavigator.tsx`](./src/app/navigation/RootNavigator.tsx)). Pra-login, login, Beranda 3 tab (`Insight`, `Transaksi`, `Growth`), lalu layar fitur. Route dibedakan untuk tamu dan user yang sudah login. |
| Alur bisnis inti | Transfer end-to-end: pilih penerima, inquiry, isi nominal, konfirmasi, geser, PIN 6 digit, bukti transaksi. Top-up e-wallet dengan alur yang sama. Chat NARA hanya menyiapkan draf; user tetap konfirmasi dan memasukkan PIN. |
| Integrasi REST API, login, fitur utama | Axios + interceptor JWT dan refresh token ([`src/services/api/client.ts`](./src/services/api/client.ts)), endpoint di [`endpoints.ts`](./src/services/api/endpoints.ts). Login email + PIN atau biometrik (`/auth/login`, `/auth/biometric`). Data server lewat TanStack Query, sesi lewat Zustand `persist(immer)` di SecureStore. |
| Konsisten dengan versi web | Mobile dan web admin memakai backend dan database yang sama. Bank tujuan transfer, provider e-wallet, quest, dan badge yang diatur admin di web dibaca aplikasi dari backend. Contohnya, provider e-wallet baru dari web langsung muncul di menu E-Wallet aplikasi. |
| Uji di emulator/perangkat | Diuji di HP Android fisik (APK dan development build) dan iPhone lewat Expo Go. Test otomatis: 164 unit test node dan 21 suite / 72 test komponen (jest-expo). |
| Build atau demo | APK Android dari EAS Build profil `preview` (mengarah ke backend publik), atau Expo Go untuk demo dari source. |
| Screenshot / rekaman | Folder [`screenshots/`](./screenshots) (tabel di bawah) dan video demo di tabel atas. |

Video merekam aplikasi di HP Android sungguhan yang tersambung ke backend live (Spring Boot + Oracle 23ai). Isinya:

| # | Alur | Bukti integrasi API |
|---|---|---|
| 1 | Beranda | Saldo, rekening, promo, top-up, tab Insight dan Growth dari REST API |
| 2 | Bukti transaksi | Riwayat per bulan dan detail transaksi dari endpoint mutasi |
| 3 | Transfer manual | Inquiry penerima, biaya BI-FAST / Online dari backend, ganti rekening, geser, layar PIN |
| 4 | Transfer lewat chat NARA | AI menyiapkan draf (`inquiryToken`), user tetap konfirmasi + PIN |
| 5 | Navigasi cepat lewat chat | "kartu kreditku di mana" membuka menu, "lihat riwayat transaksi" dihitung SQL, "buka misi" |
| 6 | wondr Wrapped | Angka bulanan dihitung backend |

Transfer di video sengaja berhenti di layar PIN supaya saldo database demo tidak terpotong.

| Beranda | Bukti transaksi | Isi nominal |
|---|---|---|
| <img src="screenshots/01-beranda.jpg" width="220"> | <img src="screenshots/02-bukti-transaksi.jpg" width="220"> | <img src="screenshots/03-isi-nominal.jpg" width="220"> |
| **Konfirmasi transfer** | **Draf transfer dari chat** | **wondr Wrapped** |
| <img src="screenshots/04-konfirmasi-transfer.jpg" width="220"> | <img src="screenshots/05-chat-draf-transfer.jpg" width="220"> | <img src="screenshots/06-wrapped.jpg" width="220"> |

**Cara memasang APK:** buka tautan APK di HP Android, unduh, lalu izinkan "Instal aplikasi tidak dikenal" untuk browser saat diminta. Tidak perlu kabel atau USB debugging. Login dengan `nara.demo@example.com` dan PIN `123456`.

---

## 1. Fitur Utama (`v1.6.2`)

- **Auth & Keamanan Perangkat:** Login PIN 6-digit & Biometrik (`expo-local-authentication`), sesi mengikuti pola Sesi 4: `useAuthStore` = `persist(immer(...))` dengan `expoSecureAdapter` (`expo-secure-store`, Keystore/Keychain), `partialize` hanya token + profil ringkas (~600 byte), `HydrationGate`, dan `queryClient.clear()` saat logout/401 (`gcTime` 60 detik, `staleTime` 30 detik). `useUiStore` juga `persist(immer(...))` di AsyncStorage, tetapi hanya menyimpan 3 flag petunjuk UI yang tidak sensitif. Anti-screenshot (`FLAG_SECURE` via `expo-screen-capture`) tersedia, tetapi dimatikan untuk build demo lewat `FEATURES.screenCaptureGuard`, `PrivacyOverlay` saat background, auto-logout idle `5 menit`, dan tutup saldo default `Rp********`.
- **Fondasi Perbankan (`wondr`):** Beranda 3 Tab (`Insight | Transaksi | Growth`), daftar rekening & portofolio aset, grafik donat *Rekap Keuanganmu* + drill-down kategori, *Bukti Transaksi* + filter multi-dimensi, alur Transfer End-to-End dengan `CustomNumpad` + `Idempotency-Key`, serta e-wallet: daftar provider dibaca dari backend (`EWALLET_PROVIDERS`, dikelola lewat web admin). Beranda menampilkan maksimal 5 kartu (yang tersambung di depan), "Lihat Semua" dan menu *E-Wallet* membuka daftar lengkap. Bisa sambungkan, putuskan sambungan (tekan lama), lalu *Top-up* + *Konfirmasi top-up* dengan geser untuk konfirmasi dan PIN. Kalau server gagal, tampil "Gagal memuat e-wallet" dengan tombol coba lagi.
- **QRIS:** scan dan bayar QRIS ditutup dengan modal "Segera Hadir" lewat `FEATURES.qris` di [`src/config/features.ts`](./src/config/features.ts), karena pembayaran QRIS di backend belum aktif. Semua pintu masuk (dock, widget, deep link) ikut tertutup.
- **Peta Lokasi BNI (`ATM & Cabang`):** peta OpenStreetMap + Leaflet di `react-native-webview` (tanpa API key), data Cabang/ATM/Agen46 dari Firestore, izin GPS `expo-location` dengan penjelasan UU PDP sebelum dialog OS, fallback Jakarta Pusat saat izin ditolak, filter kategori, jarak Haversine, dan tombol Buka Rute ke Google Maps. Lokasi user tidak pernah dikirim ke server.
- **Pilar 1 — NARA Assistance (`Chat & Voice + HITL`):** Transfer & Top-Up E-Wallet (`GoPay`, `OVO`, `LinkAja!`) via chat dan perintah suara (`expo-audio`, Two-Step Voice), lengkap dengan **4 pengaman** (`DISAMBIGUATION`, `NOT_FOUND`, `INSUFFICIENT_BALANCE`, peringatan nominal `> 5×`) serta wajib Konfirmasi + PIN.
- **Pilar 2 — Pengawas Keuangan & `wondr Wrapped`:** Tanya mutasi deterministik (`Rp0` jika kosong), deteksi anomali pengeluaran `>= 20%`, dan **6-slide `wondr Wrapped`** dengan **Mode Aman Bagikan** (nominal & partner tersembunyi default).
- **Pilar 3 — RPG Profile, 3 Badge Showcase, Dual-Track Quest & UU PDP Privacy Vault:** Profil level & *Healthy XP* (`0 XP` dari besar nominal belanja), rak pajangan 3 lencana di beranda, dompet Quest/Badge/Voucher, serta kontrol izin AI (*UU PDP No. 27/2022*).

---

## 2. Prasyarat & Instalasi

- **Node.js** `>= 20` (terverifikasi pada Node `v26.x`) & **npm**
- **Expo Go** di perangkat Android/iOS, atau **Android Emulator / iOS Simulator**

**Cara tercepat untuk mencoba dari source (tanpa menjalankan backend):**

```bash
git clone https://github.com/wildanfatah22/nara.git
cd nara
npm install
cp .env.example .env
# Pakai backend publik yang sama dengan APK:
#   EXPO_PUBLIC_API_BASE_URL=https://nara-api.omniboxx.web.id/api/v1
npx expo start -c        # scan QR dengan Expo Go
```

Login dengan `nara.demo@example.com` dan PIN `123456`.

- **Backend sendiri di laptop:** biarkan `EXPO_PUBLIC_API_BASE_URL=auto` dan jalankan `nara-services` (lihat [§3B](#b-mode-live-backend-java-25--spring-boot-420--oracle-23ai--default)).
- **Tanpa internet/backend sama sekali:** set `EXPO_PUBLIC_USE_MOCK_API=true` untuk demo offline (lihat [§3A](#a-mode-mock-demo-offline-tanpa-backend)).

---

## 3. Konfigurasi Mode Mock vs Live Backend

Salin `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Default-nya mode live (B). Mode mock hanya aktif bila `EXPO_PUBLIC_USE_MOCK_API` tepat bernilai `true`; nilai lain atau `.env` yang tidak ada berarti live.

### A. Mode Mock (Demo Offline, Tanpa Backend)
```env
EXPO_PUBLIC_USE_MOCK_API=true
```
- Hanya untuk demo tanpa laptop/backend. Data sintetis disimpan di HP, bukan dari Oracle.
- Menggunakan stateful mock adapter (`src/services/mock/*`) yang mengikuti kontrak [API_CONTRACT.md](https://github.com/dwiraamadhan/nara-services/blob/main/docs/API_CONTRACT.md).
- Kredensial demo sintetis: `nara.demo@example.com` · PIN **`123456`**.

### B. Mode Live Backend (Java 25 + Spring Boot `4.2.0` + Oracle 23ai) — Default

1. Jalankan backend [`nara-services`](https://github.com/dwiraamadhan/nara-services) di laptop. Ikuti *Quick Start* di README-nya: `docker compose up -d`, lalu `./mvnw spring-boot:run`. Cek `http://localhost:8080/swagger-ui.html` terbuka.
2. `.env` hasil `cp .env.example .env` sudah benar. Isinya:
   ```env
   EXPO_PUBLIC_USE_MOCK_API=false
   # "auto" = IP laptop yang menjalankan Metro + port 8080. Ikut berubah saat pindah Wi-Fi/hotspot.
   EXPO_PUBLIC_API_BASE_URL=auto
   # Opsional: email yang langsung terisi di layar login
   EXPO_PUBLIC_LOGIN_IDENTIFIER=nara.demo@example.com
   ```
3. Jalankan ulang Metro dengan cache bersih (`npx expo start -c`). HP dan laptop harus berada di jaringan yang sama.

Bila `auto` tidak cocok, isi URL eksplisit: `http://<IP-LAN-laptop>:8080/api/v1` untuk HP fisik, `http://10.0.2.2:8080/api/v1` untuk Android Emulator, atau `http://localhost:8080/api/v1` untuk iOS Simulator.
- Di mode ini, chat Sahabat Wondr menyembunyikan fitur yang belum didukung `nara-services`: split bill, scan struk, jadwal transfer rutin, dan bayar tagihan. Daftarnya diatur di `src/features/assistant/utils/assistantCapabilities.ts`, jadi aktifkan lagi di sana saat endpoint backend-nya siap.
- Contoh perintah cepat (*quick prompt*) memakai nama penerima dan e-wallet milik user sendiri, bukan nama demo.

### C. Konten Remote via Cloud Firestore (opsional)
Banner promo (layar pra-login dan tab Transaksi) serta ikon menu cepat bisa diganti dari Firebase tanpa rilis ulang dan tanpa menyentuh backend. Firestore hanya menyimpan konten pemasaran; saldo, transaksi, dan data nasabah tetap di backend/Oracle.

Tanpa variabel `EXPO_PUBLIC_FIREBASE_*`, app memakai banner dari backend (atau mock di mode offline) seperti biasa.

**Setup sekali di Firebase Console (paket Spark gratis):**
1. Buat project, tambahkan **Web app**, lalu salin config-nya ke `.env` (lihat `.env.example`).
2. **Firestore Database** > buat database dalam *production mode*.
3. **Rules** > tempel isi [`firestore.rules`](./firestore.rules) > *Publish* (atau `npx firebase-tools deploy --only firestore:rules`).
4. **Authentication** > aktifkan *Email/Password* > tambah 1 user admin konten.
5. **Firestore** > buat koleksi `content_admins` dengan dokumen ber-ID **UID** user admin tadi (isi field bebas, misalnya `name`).
6. Jalankan ulang Metro dengan `npx expo start -c`.

**Model data:**
| Koleksi | Isi |
|---|---|
| `app_banners/{autoId}` | `placement` (`prelogin`/`dashboard`), `title`, `subtitle`, `tag`, `periodLabel`, `bgColor` (`#RRGGBB`), `imageUrl` (https atau `null`), `order`, `active`, `createdAt`, `updatedAt` |
| `app_menu_icons/{key}` | ID = key menu (`Transfer`, `E-Wallet`, `Virtual Account`, …), field `label`, `iconUrl` (PNG/WebP https), `tileColor`, `order`, `visible`. Diatur lewat Console |
| `branch_locations/{slug}` | Titik sintetis Cabang/ATM/Agen46 untuk layar **ATM & Cabang**: `name`, `type` (`BRANCH`/`ATM`/`AGEN46`), `address`, `lat`, `lng`, `hours`, `active`, `updatedAt` |
| `content_admins/{uid}` | Penanda akun admin konten. Hanya dibuat lewat Console |

**Isi data lokasi (sekali, setelah rules terbaru di-publish):**

```bash
NARA_ADMIN_EMAIL=<email admin> NARA_ADMIN_PASSWORD=<sandi> node --env-file=.env scripts/seed-branch-locations.mjs
```

Script ini login sebagai admin konten lalu menulis 10 titik sintetis di Jakarta. ID dokumennya tetap, jadi aman dijalankan ulang.

**Kelola Konten (CRUD banner dari HP):** tekan lama nomor versi app di layar pra-login, masuk dengan akun admin, lalu tambah, ubah, nonaktifkan, atau hapus banner. Perubahan langsung muncul di app lewat `onSnapshot`.

Gambar tidak disimpan di Firestore: isi `imageUrl` dengan alamat https publik (misalnya Firebase Hosting gratis). Kalau URL kosong atau gagal dimuat, app menampilkan desain bawaan.

---

## 4. Perintah Pengembangan & Pengujian

```bash
# Jalankan Expo dev server (QR Code Expo Go)
npm start

# Jalankan langsung di Android / iOS
npm run android
npm run ios

# Validasi TypeScript strict (wajib 0 error)
npm run typecheck

# Lint (ESLint, wajib 0 error)
npm run lint

# Semua test: unit node (`test:unit`, 164 test) lalu komponen & layar jest-expo (`test:jest`, 21 suite, 72 test)
npm test
npm run test:unit        # hanya utils & mock (node --test)
npm run test:jest        # hanya komponen (jest-expo + Testing Library)
```

Test komponen ada di `src/components/__tests__/` dan test layar transaksi (PIN, Konfirmasi top-up, Berhasil) di `src/features/*/__tests__/`; test logika ada di `src/utils/__tests__/` dan `src/services/mock/__tests__/` (`*.test.mjs`).

---

## 5. Struktur Direktori

```text
src/
├── app/navigation/     # RootNavigator & typed route params
├── components/         # Shared UI, Atomic Design: atoms/ (termasuk maskot atoms/nara/), molecules/ & organisms/
├── config/             # Environment config (USE_MOCK_API, API_BASE_URL)
├── features/           # Modul fitur: auth, dashboard, transaksi, insight, growth, transfer,
│                       # ewallet, history, portfolio, qris, assistant, content (Firestore)
├── services/
│   ├── api/            # Axios HTTP client, interceptors, endpoints, TypeScript types
│   └── mock/           # Stateful mock DB, adapter, & Indonesian intent parser
├── store/              # Zustand global stores (authStore, uiStore)
├── theme/              # Design tokens (colors, typography, spacing)
├── utils/              # Formatters (IDR, WIB, masking), validators, secureStorage
└── widget/             # Widget layar utama Android (snapshot + sinkronisasi)
```

---

## 6. Build & Demo (Checkpoint 4)

- **Demo Cepat (Expo Go):** Jalankan `npx expo start --tunnel` bila perangkat uji berada di jaringan berbeda. Penguji perlu memasang Expo Go, dan tautan hanya hidup selama laptop dan Metro menyala.
- **APK vs Expo Go:** APK berdiri sendiri: cukup diunduh dan dipasang, tanpa Expo Go, laptop, atau USB debugging. USB debugging hanya dipakai untuk development build (`npm run android:dev`).
- **Build APK Android (EAS Build):**
  ```bash
  npx eas login
  npx eas build -p android --profile preview
  ```

  Profil di [`eas.json`](./eas.json):

  | Profil | Hasil | Catatan |
  |---|---|---|
  | `development` | Development client (internal) | Untuk `npx expo start --dev-client` |
  | `preview` | APK Android (internal) | Mode live |
  | `production` | Build rilis | Mode live, nomor build naik otomatis |

  File `.env` tidak ikut ter-upload ke EAS. APK tidak punya Metro, jadi `auto` tidak bisa dipakai. Profil `preview` di `eas.json` sudah berisi `EXPO_PUBLIC_API_BASE_URL=https://nara-api.omniboxx.web.id/api/v1` dan `EXPO_PUBLIC_USE_MOCK_API=false`. Config Firebase (`EXPO_PUBLIC_FIREBASE_*`) diambil dari EAS environment `preview` (`npx eas env:list --environment preview`).
  Project EAS dimiliki organisasi Expo `wizzlyws-team`. Anggota tim build dengan akun Expo masing-masing setelah diundang di expo.dev, tanpa memakai akun orang lain.

### Development build & widget

Widget layar utama Android (shortcut Tanya NARA, Perintah suara, Transfer, QRIS) butuh kode native, jadi tidak bisa dicoba di Expo Go. Pakai *development build*, yaitu APK wondr sendiri yang tetap mendukung hot reload:

```bash
# Sekali di Mac: JDK & Android SDK bawaan Android Studio
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"

npm run android:dev            # build + pasang APK ke HP (USB debugging) atau emulator
npx expo start --dev-client    # sehari-hari: buka APK tadi, bukan Expo Go
```

- Build ulang hanya saat menambah library native atau mengubah `app.json` (misalnya ukuran widget). Perubahan JS cukup hot reload.
- Folder `android/` dan `ios/` dibuat otomatis oleh `expo prebuild` dan tidak di-commit.
- Expo Go tetap bisa dipakai untuk bagian lain aplikasi. Widget hanya didaftarkan di luar Expo Go (`index.ts`).
- Daftar deep link `wondr://` ada di [`src/app/navigation/deepLinks.ts`](./src/app/navigation/deepLinks.ts).

---

## 7. Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| Login gagal / `Network Error` di mode live | HP tidak bisa menjangkau laptop. Pastikan satu Wi-Fi, backend jalan di `:8080`, lalu `npx expo start -c`. Wi-Fi kantor sering memblokir antar-perangkat: pakai hotspot HP, `npx expo start --tunnel`, atau tunnel https (cloudflared/ngrok) untuk backend. |
| `[biometric] server rejected the token (BIOMETRIC_DEVICE_NOT_ENROLLED)` | Database backend direset, jadi pendaftaran biometrik hilang. Login sekali dengan PIN, lalu aktifkan biometrik lagi. |
| QRIS hanya menampilkan "Segera Hadir" | Disengaja: `POST /qris/pay` di `nara-services` belum aktif. Set `qris: true` di `src/config/features.ts` untuk mencoba alur QRIS di mode mock. |
| Expo Go: "signed in to Expo CLI as ... and to Expo Go as ..." | Akun Expo di laptop dan di Expo Go berbeda. Jalankan `npx expo start --offline -c`, atau logout dari salah satunya. |
| Provider e-wallet baru dari web admin belum muncul | Backend yang dipakai belum versi terbaru, atau provider nonaktif. Tarik ke bawah di tab Transaksi untuk memuat ulang. |
| Saldo demo tiba-tiba kembali ke 12.500.000 | Integration test backend (`./mvnw test` penuh) memakai database yang sama. Jalankan test unit saja, lihat README `nara-services`. |
| Perubahan `.env` tidak terbaca | Variabel `EXPO_PUBLIC_*` di-inline saat bundling: jalankan ulang dengan `npx expo start -c`. |

---

## 8. Referensi Dokumen

- Kontrak API Mobile ↔ Backend: [API_CONTRACT.md](https://github.com/dwiraamadhan/nara-services/blob/main/docs/API_CONTRACT.md) (juga `openapi.yaml` dan koleksi Postman di folder `docs/` repo yang sama)
- Backend: [nara-services](https://github.com/dwiraamadhan/nara-services)
- Web admin: [alp-nara-web-app](https://github.com/Nara-ALP/alp-nara-web-app)
