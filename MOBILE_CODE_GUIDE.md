# Panduan Belajar Kode Mobile NARA (`nara/`)

Panduan ini untuk kamu yang ingin memahami cara kerja aplikasi mobile dari nol: library apa yang dipakai dan untuk apa, di mana data disimpan, bagaimana layar memanggil backend, dan bagaimana error ditangani. Setiap bagian menunjuk ke file asli, jadi kamu bisa membuka kodenya sambil membaca.

Urutan baca yang disarankan: bagian 1 sampai 4 dulu (gambaran besar), lalu bagian 5 untuk alur API, sisanya sesuai kebutuhan.

## Daftar isi

1. [Gambaran besar](#1-gambaran-besar)
2. [Library yang dipakai dan fungsinya](#2-library-yang-dipakai-dan-fungsinya)
3. [Struktur folder](#3-struktur-folder)
4. [State management: tiga tempat menyimpan data](#4-state-management-tiga-tempat-menyimpan-data)
5. [Cara aplikasi terhubung ke API](#5-cara-aplikasi-terhubung-ke-api)
6. [Mode mock vs backend asli](#6-mode-mock-vs-backend-asli)
7. [Navigasi antar layar](#7-navigasi-antar-layar)
8. [Login, token, dan sesi](#8-login-token-dan-sesi)
9. [Contoh lengkap: transfer dengan PIN](#9-contoh-lengkap-transfer-dengan-pin)
10. [Chat NARA dan perintah suara](#10-chat-nara-dan-perintah-suara)
11. [Error handling](#11-error-handling)
12. [Konfigurasi, feature flag, dan tema](#12-konfigurasi-feature-flag-dan-tema)
13. [Testing dan pengecekan](#13-testing-dan-pengecekan)
14. [Resep: menambah fitur baru](#14-resep-menambah-fitur-baru)
15. [Kamus istilah](#15-kamus-istilah)

---

## 1. Gambaran besar

Aplikasi ini dibuat dengan **React Native** lewat **Expo**. Kodenya TypeScript, satu kode untuk Android dan iOS. Saat development, aplikasi dibuka di HP lewat **Expo Go** dengan memindai QR dari `npm start`.

Alur data dari layar sampai backend:

```text
Layar (screens/)                        contoh: TransferConfirmScreen
   │  memanggil
   ▼
Hook fitur (features/<fitur>/hooks/)    contoh: useAccounts(), useExecuteTransferMutation()
   │  memakai TanStack Query untuk cache & loading
   ▼
apiService (services/index.ts)          pintu tunggal: pilih MOCK atau API ASLI
   │
   ├── mockApiService  ──► data palsu di HP (services/mock/)
   └── realApiService  ──► httpClient (axios) ──► backend nara-services /api/v1
```

Aturan praktisnya: layar tidak pernah memanggil `axios` langsung. Layar memanggil hook, hook memanggil `apiService`.

`App.tsx` adalah titik awal. Isinya membungkus seluruh aplikasi dengan beberapa "provider", lalu menampilkan navigator:

```tsx
<GestureHandlerRootView>        // gesture (swipe, drag bottom sheet)
  <SafeAreaProvider>            // jarak aman dari notch / status bar
    <QueryClientProvider>       // TanStack Query (cache data server)
      <RootNavigator />         // semua layar
      <ComingSoonModal /> <TopToast /> <AppPrivacyCover />  // lapisan global
```

`App.tsx` juga memantau saat aplikasi masuk background:
- layar ditutup cover privasi supaya saldo tidak terlihat di app switcher;
- kalau aplikasi ditinggal lebih dari 5 menit (`SESSION_IDLE_TIMEOUT_MS`), user otomatis logout saat kembali;
- data yang sudah basi (saldo, riwayat) diambil ulang saat aplikasi aktif lagi.

## 2. Library yang dipakai dan fungsinya

Daftar lengkap ada di `nara/package.json`. Yang paling sering kamu temui:

| Library | Dipakai untuk | Contoh di kode |
|---|---|---|
| `expo` (SDK 58), `react-native` 0.88 | Fondasi aplikasi | semua file |
| `@react-navigation/native-stack` | Pindah antar layar | `src/app/navigation/RootNavigator.tsx` |
| `zustand` | State global di HP (login, UI, chat) | `src/store/*.ts` |
| `immer` | Mengubah state bersarang dengan sintaks biasa, tanpa salin manual | `uiStore`, `createAssistantChatStore` |
| `@tanstack/react-query` | Mengambil, menyimpan cache, dan memperbarui data dari server | `src/features/*/hooks/*.ts` |
| `axios` | Mengirim request HTTP ke backend | `src/services/api/client.ts` |
| `expo-secure-store` | Menyimpan token & data rahasia secara terenkripsi | `src/utils/secureStorage.ts` |
| `@react-native-async-storage/async-storage` | Menyimpan preferensi biasa (tidak rahasia) | `src/utils/secureStorage.ts`, mock DB |
| `expo-local-authentication` | Sidik jari / Face ID | `src/features/auth/utils/biometricPrompt.ts` |
| `expo-crypto` | Membuat token acak untuk biometrik | `biometricPrompt.ts` |
| `expo-audio` | Merekam suara untuk perintah NARA | `src/features/assistant/hooks/` |
| `expo-screen-capture` | Menghitamkan layar PIN saat direkam (bisa dimatikan) | `src/hooks/useScreenCaptureGuard.ts` |
| `react-native-reanimated`, `react-native-gesture-handler`, `react-native-worklets` | Animasi halus & gesture | maskot, Wrapped, bottom sheet, `src/components/molecules/SlideToConfirm.tsx` (geser untuk transfer) |
| `@react-native-community/netinfo` | Tahu HP sedang online atau offline | `App.tsx` (`onlineManager`) |
| `react-native-android-widget`, `expo-dev-client` | Widget layar utama Android, development build | `src/widget/`, `index.ts` |
| `@gorhom/bottom-sheet` | Panel yang muncul dari bawah | `src/components/atoms/BottomSheetModal.tsx` |
| `react-native-svg`, `lucide-react-native` | Gambar vektor & ikon | maskot NARA, ikon |
| `react-native-view-shot`, `expo-sharing`, `expo-media-library` | Menyimpan/membagikan kartu Wrapped & bukti transfer | `features/assistant/components/wrapped/share/` |
| `expo-clipboard` | Salin nomor rekening / referensi | bukti transaksi |

## 3. Struktur folder

```text
nara/
├── App.tsx                 # titik awal aplikasi
├── .env                    # konfigurasi lokal (mock/live, URL backend), tidak di-commit
└── src/
    ├── app/navigation/     # daftar layar (RootNavigator) & tipe parameter tiap layar
    ├── components/         # komponen UI yang dipakai banyak fitur, diimpor dari '@/components'
    │   ├── atoms/          #   unit terkecil: PrimaryButton, TextField, SheetHandle, ... + nara/ (maskot)
    │   ├── molecules/      #   gabungan atom: ScreenHeader, CustomNumpad, SlideToConfirm, ...
    │   └── organisms/      #   bagian layar utuh: bottom sheet, modal, toast, error boundary
    ├── config/             # env.ts (mock/live, URL) & features.ts (saklar fitur)
    ├── features/           # satu folder per fitur
    │   └── <fitur>/
    │       ├── screens/    #   layar penuh
    │       ├── components/ #   potongan UI khusus fitur itu
    │       ├── hooks/      #   logika & pengambilan data
    │       └── utils/      #   fungsi bantu murni (tanpa UI)
    ├── hooks/              # hook umum (useDebouncedValue, useScreenCaptureGuard)
    ├── services/
    │   ├── index.ts        # apiService: saklar mock / asli
    │   ├── api/            # koneksi ke backend asli
    │   └── mock/           # backend palsu di dalam HP
    ├── store/              # Zustand: authStore, uiStore, assistantChatStore
    ├── theme/              # warna, ukuran huruf, jarak (design token wondr)
    └── utils/              # format Rupiah/tanggal, validasi, secureStorage, queryClient
```

Fitur yang ada di `src/features/`:

| Folder | Isi |
|---|---|
| `auth` | Splash, pra-login, login password/PIN, biometrik |
| `dashboard` | Beranda dengan 3 tab: Insight, Transaksi, Growth |
| `transaksi`, `insight`, `growth` | Isi tiap tab beranda |
| `history` | Riwayat transaksi & filter |
| `transfer` | Pilih penerima, isi nominal, konfirmasi, PIN, bukti transfer |
| `qris` | Scan & bayar QRIS |
| `portfolio` | Daftar rekening & portofolio |
| `assistant` | Chat NARA, suara, Wrapped, quest, lencana, privasi |

Pola ini disebut *feature-based structure*: semua yang berhubungan dengan satu fitur dikumpulkan di satu folder, jadi kalau mau mengubah fitur transfer, kamu cukup membuka `features/transfer/`.

### Atomic Design

Komponen bersama mengikuti Atomic Design dari materi sesi 2 (slide 17). Slide hanya memakai atom, molekul, dan layar; proyek ini menambah lapis organisme untuk bottom sheet, modal, dan overlay yang sudah berupa bagian layar utuh.

| Lapisan | Aturan | Contoh |
|---|---|---|
| Atom (`src/components/atoms/`) | Unit UI terkecil. Tidak memakai komponen buatan kita yang lain, hanya `View`, `Text`, `Pressable`, dan library. | `PrimaryButton`, `TextField`, `SheetHandle`, `WondrLogo`, `SkeletonShimmer`, `BrandedLoader`, `BottomSheetModal`, `NaraMascot` |
| Molekul (`src/components/molecules/`) | Merakit atom atau beberapa elemen menjadi satu bagian UI dengan satu tugas. Data masuk lewat props, aksi keluar lewat callback. | `ScreenHeader`, `SegmentedPillTabs`, `SettingToggleRow`, `CustomNumpad`, `SlideToConfirm`, `QueryErrorState`, `FloatingQRISButton` |
| Organisme (`src/components/organisms/`) | Bagian layar utuh atau overlay yang berdiri sendiri, dirakit dari atom dan molekul. | `ComingSoonModal`, `MaintenanceBottomSheet`, `SourceAccountPickerModal`, `PrivacyOverlay`, `TopToast`, `AppErrorBoundary` |
| Layar (`src/features/<fitur>/screens/`) | Mengambil data dan state, lalu merakit molekul. | `DashboardScreen`, `TransferConfirmScreen`, `SahabatWondrScreen` |

Semua atom dan molekul diekspor dari satu pintu, `src/components/index.ts`, jadi fitur cukup menulis `import { PrimaryButton } from '@/components'` tanpa perlu tahu foldernya. Komponen yang hanya dipakai satu fitur tetap di `src/features/<fitur>/components/`.

## 4. State management: tiga tempat menyimpan data

"State" adalah data yang bisa berubah dan memengaruhi tampilan. Aplikasi ini memisahkan state menjadi tiga jenis, dan masing-masing punya tempat sendiri.

| Jenis data | Contoh | Disimpan di | Kenapa di situ |
|---|---|---|---|
| Data milik server | saldo, rekening, riwayat, daftar penerima | **TanStack Query** (cache) | Sumber kebenarannya backend; perlu loading, cache, dan ambil ulang otomatis |
| State aplikasi di HP | sudah login?, tab aktif, saldo disembunyikan?, toast | **Zustand** (`src/store/`) | Hanya ada di HP, dipakai banyak layar |
| State satu layar | isi input nominal, modal terbuka | `useState` di komponen itu | Tidak dipakai layar lain |

Yang rahasia (token login, token biometrik) tidak disimpan di state biasa, melainkan di **SecureStore** (Keychain di iOS, Keystore di Android) lewat `src/utils/secureStorage.ts`.

### 4.1 Zustand: state global sederhana

Zustand membuat "store", yaitu objek berisi data dan fungsi untuk mengubahnya. Komponen mana pun bisa membacanya tanpa harus mengoper props dari atas.

Contoh dari `src/store/authStore.ts` (diringkas):

```ts
export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  user: null,

  setSession: async (session) => {
    await secureStorage.setTokens(session.accessToken, session.refreshToken); // token ke SecureStore
    set({ isAuthenticated: true, user: session.user });                       // state ke store
  },
  ...
}));
```

Cara memakai di komponen:

```tsx
const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
```

Fungsi `(s) => s.isAuthenticated` disebut *selector*. Komponen hanya render ulang kalau nilai yang dipilih berubah, bukan setiap kali isi store berubah.

**Immer.** State Zustand tidak boleh diubah langsung; setiap perubahan harus menghasilkan objek baru. Untuk data bersarang, salinan manualnya jadi panjang. `uiStore` dan `createAssistantChatStore` memakai middleware `immer` (`zustand/middleware/immer`), jadi setter boleh menulis seolah mengubah langsung dan Immer yang membuat salinannya:

```ts
// tanpa Immer
hideToast: () => set((state) => ({ toast: { ...state.toast, visible: false } })),

// dengan Immer (src/store/uiStore.ts)
hideToast: () =>
  set((state) => {
    state.toast.visible = false;
  }),
```

`set({ ... })` biasa tetap jalan seperti sebelumnya. Di store chat, pesan ditambah dengan `state.messages.push(...)`. Karena Immer membekukan state di mode development, data yang diambil dari store jangan diubah di tempat (misalnya `.sort()` langsung pada array store); salin dulu dengan `[...arr]`.

Di luar komponen (misalnya di `App.tsx` atau di interceptor), store dibaca dengan `useAuthStore.getState()`.

Tiga store yang ada:

| Store | Isi |
|---|---|
| `authStore.ts` | Status login, data user, waktu aktivitas terakhir, fungsi `setSession` / `logout` |
| `uiStore.ts` | Tab dashboard aktif, saldo disembunyikan, toast, modal "Segera Hadir", filter riwayat, penanda splash, tawaran biometrik |
| `assistantChatStore.ts` | Percakapan chat NARA (pesan, status kirim, rekam suara). Dibuat oleh `createAssistantChatStore.ts`, dihapus saat logout |

### 4.2 TanStack Query: data dari server

TanStack Query (dulu bernama React Query) mengurus hal-hal yang merepotkan saat mengambil data: status loading, error, cache, ambil ulang, dan mencegah request ganda.

Contoh dari `src/features/transaksi/hooks/useTransaksiData.ts`:

```ts
export function useAccounts() {
  const query = useQuery({
    queryKey: queryKeys.accounts,          // "nama laci" cache: ['accounts']
    queryFn: () => apiService.getAccounts(), // cara mengambil datanya
  });
  return { ...query, accounts: query.data ?? [] };
}
```

Di layar cukup:

```tsx
const { accounts, isLoading, isError, refetch } = useAccounts();
```

Yang terjadi di belakang:
1. Pertama kali dipanggil, data diambil dari server dan disimpan di cache dengan kunci `['accounts']`.
2. Layar lain yang memanggil `useAccounts()` langsung mendapat data dari cache, tidak request lagi.
3. Data dianggap "segar" selama 30 detik (`staleTime` di `src/utils/queryClient.ts`). Setelah itu, data diambil ulang saat layar dibuka lagi atau aplikasi kembali aktif.
4. Kalau gagal karena jaringan atau error 5xx, dicoba ulang satu kali (`src/utils/queryRetry.ts`). Error 4xx (misalnya validasi) tidak dicoba ulang.
5. Status online dibaca dari NetInfo (`onlineManager` di `App.tsx`). Saat sinyal hilang, query berhenti mencoba; saat sinyal kembali, data diambil ulang otomatis. Mutation sengaja **tidak** ditunda saat offline (`networkMode: 'always'`): transfer harus langsung gagal dengan pesan error, bukan terkirim diam-diam beberapa menit kemudian.
6. Dashboard dan Riwayat Transaksi bisa ditarik ke bawah untuk refresh (`src/hooks/usePullToRefresh.ts`).

**Query key** dikumpulkan di satu file, `src/services/api/queryKeys.ts`, supaya tidak ada salah ketik dan mudah dihapus sekaligus.

**Mutation** dipakai untuk aksi yang mengubah data (transfer, klaim quest, simpan penerima). Setelah berhasil, cache terkait ditandai basi (`invalidateQueries`) supaya saldo dan riwayat otomatis diperbarui. Contohnya ada di bagian 9.

Kalau sebuah mutation gagal, `queryClient.ts` otomatis menampilkan toast error, kecuali mutation itu memberi tanda `meta: { silentError: true }` karena layarnya menampilkan error sendiri (misalnya layar PIN).

## 5. Cara aplikasi terhubung ke API

Ada empat file utama di `src/services/api/`:

| File | Tugas |
|---|---|
| `client.ts` | Membuat `httpClient` (axios) dan interceptor: tempel token, refresh token, ubah error |
| `endpoints.ts` | `realApiService`: satu fungsi untuk setiap endpoint backend |
| `types.ts` | Tipe TypeScript untuk semua request & response, termasuk interface `WondrApiService` |
| `errorCodes.ts` | Menerjemahkan kode error backend (`NARA-4003`, dst.) ke kode yang dipahami aplikasi |

### 5.1 Alamat backend

`src/config/env.ts` membaca `.env`:

```bash
EXPO_PUBLIC_USE_MOCK_API=false
EXPO_PUBLIC_API_BASE_URL=auto            # atau URL lengkap, mis. https://nara-api.omniboxx.web.id/api/v1
```

Dengan `auto`, `src/utils/apiBaseUrl.ts` mengambil IP laptop dari alamat Metro (server Expo), lalu memakai `http://<IP-laptop>:8080/api/v1`. HP dan laptop harus satu Wi-Fi. Jangan pakai `localhost`: di HP, `localhost` berarti HP itu sendiri.

Variabel `EXPO_PUBLIC_*` dibaca saat bundle dibuat, jadi setelah mengubah `.env`, jalankan ulang `npx expo start -c`.

### 5.2 Satu fungsi per endpoint

`endpoints.ts` berisi objek `realApiService`. Setiap fungsi memanggil satu endpoint:

```ts
getAccounts: () => unwrap(httpClient.get<ApiResponse<AccountItem[]>>('/accounts')),
```

Backend selalu membungkus respons seperti ini:

```json
{ "success": true, "data": { ... }, "timestamp": "..." }
```

Fungsi `unwrap` mengambil isi `data` saja, jadi hook dan layar langsung menerima datanya.

Daftar semua endpoint ada di [`nara-services/docs/API_CONTRACT.md`](../nara-services/docs/API_CONTRACT.md). Tipe di `types.ts` harus selalu sama dengan kontrak itu.

### 5.3 Interceptor: pekerjaan otomatis di setiap request

Interceptor adalah fungsi yang dijalankan axios sebelum request dikirim dan setelah respons diterima. Di `client.ts`:

**Sebelum request dikirim:**
- tambahkan `X-Device-Id` (ID unik HP, dibuat sekali lalu disimpan) dan `X-Request-Id` (ID acak per request untuk melacak log di backend);
- tambahkan `Authorization: Bearer <accessToken>`, kecuali untuk endpoint publik (`/auth/login`, `/auth/biometric`, `/auth/refresh`, `/promos`);
- untuk upload suara (`FormData`), hapus `Content-Type` supaya axios membuat batas multipart sendiri.

**Setelah respons diterima (kalau error):**
1. Error diubah jadi `ApiClientError` dengan pesan Bahasa Indonesia. Tanpa respons sama sekali berarti `NETWORK_ERROR` ("Koneksi terputus...") atau `TIMEOUT`.
2. Kalau kodenya berarti sesi sudah tidak berlaku (misalnya sesi dicabut admin), user langsung di-logout.
3. Kalau `401` karena access token kedaluwarsa, aplikasi:
   - menukar refresh token dengan token baru lewat `/auth/refresh`,
   - mengulang request yang tadi gagal dengan token baru,
   - user tidak merasakan apa-apa.
4. Kalau refresh juga gagal, user di-logout.

Satu detail penting: kalau lima request gagal bersamaan karena token kedaluwarsa, refresh hanya dilakukan **satu kali** (`refreshAccessTokenOnce`), dan kelimanya menunggu hasil yang sama. Backend menganggap refresh token yang dipakai dua kali sebagai serangan dan mencabut semua sesi, jadi ini wajib.

### 5.4 Batas waktu (timeout)

| Request | Timeout |
|---|---|
| Biasa | 15 detik |
| Chat NARA | 20 detik |
| Suara NARA (upload + transkripsi) | 35 detik |

### 5.5 Alur lengkap satu request

Contoh: membuka tab Transaksi.

```text
TransaksiTab render
  → useAccounts()                        (hook)
  → useQuery cek cache ['accounts']      (belum ada / sudah basi)
  → apiService.getAccounts()             (services/index.ts → realApiService)
  → httpClient.get('/accounts')          (axios)
      interceptor: + X-Device-Id, X-Request-Id, Authorization
  → GET http://<IP>:8080/api/v1/accounts
  ← { success: true, data: [ ...rekening ] }
  → unwrap → array rekening
  → disimpan di cache, isLoading = false
  → TransaksiTab render ulang dengan data
```

## 6. Mode mock vs backend asli

Aplikasi bisa jalan tanpa backend. `src/services/index.ts`:

```ts
export const apiService: WondrApiService = ENV.USE_MOCK_API
  ? loadMockApiService()   // backend palsu di HP
  : realApiService;        // backend asli
```

Keduanya mengikuti interface yang sama (`WondrApiService` di `types.ts`). Karena itu, hook dan layar tidak perlu tahu sedang memakai yang mana.

| | Mode mock (`EXPO_PUBLIC_USE_MOCK_API=true`, default) | Mode live (`=false`) |
|---|---|---|
| Data dari | `src/services/mock/mockDb.ts` | Backend `nara-services` + Oracle |
| Disimpan | AsyncStorage di HP (`mockPersistence.ts`), jadi transaksi demo tidak hilang saat aplikasi ditutup | Database |
| Chat NARA | Parser aturan sederhana di HP (`assistantEngine.ts`, `assistantParser.ts`) | NLU di backend |
| Jeda | Disimulasikan (`SIMULATED_LATENCY_MS`) | Jeda jaringan asli |
| Kegunaan | Demo tanpa internet/backend, development UI | Integrasi sungguhan |

File mock hanya dimuat (`require`) saat mode mock aktif, jadi tidak ikut membebani mode live.

Aturan proyek: **setiap endpoint baru harus punya versi mock juga**, supaya aplikasi tetap bisa didemokan tanpa backend.

## 7. Navigasi antar layar

Semua layar didaftarkan di `src/app/navigation/RootNavigator.tsx` memakai *native stack* (tumpukan layar, seperti tumpukan kartu: layar baru ditaruh di atas, tombol back mengambilnya).

Daftar layar dibagi dua berdasarkan status login:

```tsx
{!isAuthenticated ? (
  <> Splash, PreLogin, AuthLogin </>
) : (
  <> Dashboard, TransferHub, TransferConfirm, PinVerification, SahabatWondr, ... </>
)}
```

Akibatnya, saat `authStore.isAuthenticated` berubah jadi `true`, navigator otomatis pindah ke Dashboard. Saat logout, semua layar setelah login hilang dan user kembali ke PreLogin. Tidak ada kode `navigate('Dashboard')` setelah login.

Parameter setiap layar diberi tipe di `src/app/navigation/types.ts` (`RootStackParamList`). Contoh: `PinVerification` wajib menerima `draft` dan `idempotencyKey`. TypeScript akan error kalau kamu lupa mengirimnya.

Beberapa opsi yang dipakai:
- `presentation: 'modal'` untuk layar login dan PIN (muncul dari bawah);
- `gestureEnabled: false` di `TransferSuccess`, supaya user tidak bisa swipe kembali ke layar PIN setelah transfer berhasil.

Fitur yang disembunyikan lewat feature flag (misalnya `PrivacyVault`) tidak didaftarkan sama sekali.

### Deep link dan widget Android

Aplikasi bisa dibuka lewat link `wondr://`. Daftarnya ada di `src/app/navigation/deepLinks.ts`, dan pengaturannya di `linking.ts`:

| Link | Layar |
|---|---|
| `wondr://nara` | Chat NARA |
| `wondr://nara?autoStartVoice=1` | Chat NARA, langsung merekam suara |
| `wondr://transfer` | Transfer Hub |
| `wondr://qris` | Scan QRIS |
| `wondr://nara?initialPrompt=...` | Chat NARA, langsung mengirim prompt (chip di widget Besar) |

Link ini dipakai oleh tiga widget layar utama Android di `src/widget/NaraWidget.tsx`: Kecil (2×2), sedang (4×2), dan Besar (4×4). Saldo selalu tampil `Rp********`, karena layar utama HP bisa dilihat orang lain.

- **Data widget.** Widget digambar tanpa token, jadi tidak bisa memanggil API. Saat Dashboard terbuka, `useWidgetSync` menyimpan *snapshot* ke AsyncStorage (`src/widget/widgetStore.ts`) lalu menggambar ulang widget. Isinya hanya nama depan, nama produk rekening utama, dan maksimal 2 prompt dari penerima/e-wallet user sendiri. Saldo, nomor rekening, dan token tidak pernah disimpan.
- **State widget.** Loading (skeleton saat membaca snapshot), Terkunci (tidak ada snapshot: belum pernah login di HP ini, atau sudah logout, karena `clearLocalSession` menghapus snapshot), Error (gagal membaca, dengan tombol "Coba lagi"), dan normal. Efek tekan memakai ripple bawaan Android. Shadow dibuat dari dua lapisan transparan di bawah kartu, karena widget tidak punya elevation.
- **Login cepat.** Kalau user belum login, layar tujuan belum ada di navigator. `linking.ts` menyimpan link itu, dan `PreLoginScreen` langsung memunculkan dialog sidik jari (atau membuka halaman password kalau sidik jari belum aktif). Setelah login berhasil, `RootNavigator` membuka layar tujuan.
- Dashboard selalu diletakkan di bawah layar tujuan (`initialRouteName`), jadi tombol back kembali ke Dashboard.
- Widget butuh kode native, jadi **tidak bisa dicoba di Expo Go**. Lihat README bagian "Development build & widget". Pendaftaran widget di `index.ts` dilewati di Expo Go, jadi bagian lain app tetap bisa dikerjakan di Expo Go.

## 8. Login, token, dan sesi

Ada dua token dari backend:

| Token | Umur | Dipakai untuk |
|---|---|---|
| Access token (JWT) | pendek | Ditempel di setiap request (`Authorization: Bearer ...`) |
| Refresh token | panjang | Meminta access token baru saat yang lama kedaluwarsa |

Keduanya disimpan di SecureStore, bukan di Zustand atau AsyncStorage.

Alur login dengan password/PIN:

```text
AuthLoginModal → useAuthActions → apiService.login({ email, pin, deviceId })
  ← { accessToken, refreshToken, user }
  → authStore.setSession()  → simpan token ke SecureStore, isAuthenticated = true
  → RootNavigator otomatis menampilkan Dashboard
  → kalau HP punya sidik jari tapi belum aktif: muncul BiometricOfferSheet
```

Logout (`authStore.logout`) memanggil `/auth/logout`, lalu tetap membersihkan semuanya di HP walaupun request gagal:
- token dihapus dari SecureStore,
- seluruh cache TanStack Query dikosongkan (supaya data user sebelumnya tidak terlihat user berikutnya),
- chat NARA dikosongkan,
- state UI milik user direset.

Detail login biometrik (sidik jari / Face ID, token yang dikunci Keystore) ada di [13_BIOMETRIC_AUTH_GUIDE.md](../docs/13_BIOMETRIC_AUTH_GUIDE.md).

## 9. Contoh lengkap: transfer dengan PIN

Transfer adalah alur paling sensitif, jadi ada beberapa pengaman.

```text
TransferHub         pilih penerima
TransferDetail      isi nominal & catatan
  → inquiryTransfer()            backend menghitung biaya & membuat draft (belum potong saldo)
TransferConfirm     tampilkan ringkasan dari backend
  → idempotencyKey = createIdempotencyKey()   dibuat SEKALI saat layar ini dibuka
  → user menggeser tombol sampai ujung (SlideToConfirm), tap biasa tidak cukup
PinVerification     user mengetik 6 digit PIN
  → executeTransfer(payload, idempotencyKey)  header 'Idempotency-Key'
TransferSuccess     bukti transfer; tombol back Android diarahkan ke Dashboard,
                    bukan kembali ke layar Konfirmasi
```

Setiap baris di Riwayat Transaksi bisa diketuk untuk membuka `TransactionDetail` (detail dan tombol bagikan bukti).

Hook untuk eksekusi (`src/features/transfer/hooks/useTransferData.ts`):

```ts
export function useExecuteTransferMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ payload, idempotencyKey }) =>
      apiService.executeTransfer(payload, idempotencyKey),
    meta: { silentError: true },   // layar PIN menampilkan error sendiri (PIN salah, terkunci)
    onSuccess: () => invalidateAfterPayment(qc, [queryKeys.transfers.recipientsAll]),
  });
}
```

Kenapa `Idempotency-Key` penting: kalau koneksi putus tepat setelah tombol ditekan dan user menekan lagi, kedua request membawa key yang sama. Backend mengenali key itu dan **tidak memotong saldo dua kali**.

Setelah berhasil, `invalidateAfterPayment` menandai cache rekening/saldo, rekap insight, riwayat, quest, dan daftar penerima sebagai basi (daftar kuncinya di `BALANCE_AFFECTED_KEYS`, `queryKeys.ts`), sehingga saat user kembali ke beranda, saldonya sudah terbaru.

Error PIN dari backend:
- `INVALID_PIN` (`NARA-4003`): PIN salah, sisa percobaan ditampilkan;
- `PIN_LOCKED` (`NARA-4008`): salah 3 kali, terkunci 15 menit.

## 10. Chat NARA dan perintah suara

Folder: `src/features/assistant/`.

- **Percakapan** disimpan di `assistantChatStore` (Zustand), bukan di state layar. Karena itu, user bisa pergi ke layar konfirmasi transfer dari chat lalu kembali, dan chatnya masih ada.
- **Kirim pesan**: store menambahkan bubble user, menampilkan "NARA sedang berpikir", lalu memanggil `apiService.sendAssistantMessage()`. Respons backend berisi `intentType` (misalnya `TRANSFER`, `SPENDING_ANOMALY`) dan `payload`.
- **Kartu hasil**: `components/AssistantIntentCards.tsx` memilih kartu yang sesuai dengan `intentType`, misalnya draft transfer, daftar anomali pengeluaran, atau mutasi.
- **Tebakan cepat di HP**: `utils/tier0PreClassifier.ts` menebak maksud pesan secara lokal supaya animasi maskot bisa langsung bereaksi sebelum backend menjawab. Keputusan akhir tetap dari backend.
- **Perintah Wrapped**: pesan yang menyebut "wrapped" atau "kilas balik" dijawab langsung oleh store dengan tombol "Buka wondr Wrapped", tanpa ke backend (backend tidak punya intent Wrapped).
- **AI tidak pernah memindahkan uang**. Kartu draft dari chat selalu membuka layar konfirmasi dan PIN yang sama dengan transfer manual.

Perintah suara:
1. `expo-audio` merekam maksimal 30 detik dalam format `.m4a`.
2. File dikirim sebagai multipart (`FormData`) ke `/assistant/voice/transcribe` (hanya transkrip) atau `/assistant/voice` (transkrip + langsung diproses).
3. Backend mengubah suara jadi teks lewat layanan speech-to-text (Groq Whisper), lalu diproses seperti chat biasa.
4. Kalau gagal, `utils/voiceErrorMapper.ts` mengubah error jadi pesan Bahasa Indonesia, misalnya "Layanan transkripsi suara belum aktif".

## 11. Error handling

Ada beberapa lapis, dari yang paling dekat ke backend:

| Lapis | File | Yang dilakukan |
|---|---|---|
| Interceptor | `services/api/client.ts` | Semua error jadi `ApiClientError` (pesan, status HTTP, kode) |
| Penerjemah kode | `services/api/errorCodes.ts` | `NARA-4007` → `INSUFFICIENT_BALANCE`, dst. |
| Mutation global | `utils/queryClient.ts` | Aksi yang gagal otomatis memunculkan toast merah |
| Layar | `components/QueryErrorState.tsx` | Tampilan "gagal memuat" + tombol coba lagi |
| Seluruh aplikasi | `components/AppErrorBoundary.tsx` | Menangkap crash render supaya aplikasi tidak tertutup paksa |

Contoh memeriksa error spesifik di kode:

```ts
if (error instanceof ApiClientError && error.code === 'PIN_LOCKED') {
  // tampilkan pesan terkunci
}
```

Kalau backend menambah kode error baru, daftarkan di `BACKEND_ERROR_CODE_MAP` di `errorCodes.ts`.

## 12. Konfigurasi, feature flag, dan tema

**`.env`** (salin dari `.env.example`, tidak di-commit):

| Variabel | Arti |
|---|---|
| `EXPO_PUBLIC_USE_MOCK_API` | `true` = backend palsu di HP, `false` = backend asli |
| `EXPO_PUBLIC_API_BASE_URL` | `auto` atau URL lengkap backend |
| `EXPO_PUBLIC_LOGIN_IDENTIFIER` | Email yang otomatis terisi di layar login |

**`src/config/features.ts`**: saklar untuk fitur yang sudah ada di kode tapi sedang disembunyikan.

| Flag | Fungsi |
|---|---|
| `privacyVault` | Tampilkan menu pengaturan privasi AI |
| `screenCaptureGuard` | Hitamkan layar PIN/login saat screenshot atau rekam layar. Mati untuk demo, nyalakan untuk produksi |

**`src/theme/`**: warna (`colors.ts`, palet wondr: oranye `#FF6B18`, toska `#71D4C5`, gelap `#1C1D21`), ukuran huruf (`typography.ts`), dan jarak (`spacing.ts`). Gunakan token dari sini, jangan menulis kode warna langsung di komponen.

**Format angka dan tanggal** ada di `src/utils/formatters.ts`: Rupiah `Rp500.000`, persen `85,6%`, tanggal WIB. Jangan membuat formatter baru.

## 13. Testing dan pengecekan

Jalankan dari folder `nara/`:

```bash
npm run typecheck   # cek tipe TypeScript, wajib 0 error
npm run lint        # cek gaya & aturan React hooks
npm test            # unit test (119 test)
```

Test ada di `src/utils/__tests__/` dan `src/services/mock/__tests__/`. Yang diuji adalah logika murni tanpa UI, misalnya:
- format Rupiah dan tanggal,
- resolusi URL backend,
- tebakan intent chat,
- pemetaan error suara,
- perilaku mock API (transfer, saldo, quest).

Test dijalankan dengan test runner bawaan Node (`node --test`), bukan Jest, jadi cepat dan tanpa emulator.

## 14. Resep: menambah fitur baru

Misalnya ingin menampilkan daftar voucher dari endpoint baru `GET /vouchers`.

1. **Cek kontrak** di `nara-services/docs/API_CONTRACT.md`. Kalau belum ada, sepakati dulu dengan tim backend.
2. **Tipe**: tambahkan `VoucherItem` dan fungsi `getVouchers` di interface `WondrApiService` (`src/services/api/types.ts`).
3. **API asli**: tambahkan di `realApiService` (`endpoints.ts`):
   ```ts
   getVouchers: () => unwrap(httpClient.get<ApiResponse<VoucherItem[]>>('/vouchers')),
   ```
4. **Mock**: tambahkan versi palsunya di `src/services/mock/mockAdapter.ts`. TypeScript akan error sampai langkah ini selesai, karena mock harus memenuhi interface yang sama.
5. **Query key**: tambahkan di `queryKeys.ts`, misalnya `vouchers: ['vouchers'] as const`.
6. **Hook** di `src/features/<fitur>/hooks/`:
   ```ts
   export function useVouchers() {
     return useQuery({ queryKey: queryKeys.vouchers, queryFn: () => apiService.getVouchers() });
   }
   ```
7. **Layar**: panggil `useVouchers()`, tampilkan `SkeletonShimmer` saat loading dan `QueryErrorState` saat error.
8. **Layar baru?** Daftarkan di `RootNavigator.tsx` dan tambahkan tipenya di `navigation/types.ts`.
9. Jalankan `npm run typecheck && npm run lint && npm test`.

## 15. Kamus istilah

| Istilah | Arti singkat |
|---|---|
| Expo / Expo Go | Kerangka di atas React Native; Expo Go adalah aplikasi di HP untuk membuka proyek saat development |
| Metro | Server di laptop yang mengirim kode JavaScript ke HP (`npm start`) |
| Hook | Fungsi React berawalan `use...` yang menyimpan state atau menjalankan efek |
| Store (Zustand) | Wadah state global yang bisa dibaca semua komponen |
| Selector | Fungsi kecil untuk memilih sebagian isi store, mis. `(s) => s.user` |
| Query / Mutation | Query = membaca data server; Mutation = aksi yang mengubah data server |
| Query key | Nama unik untuk cache sebuah query |
| Invalidate | Menandai cache basi supaya diambil ulang |
| Interceptor | Fungsi axios yang otomatis jalan di setiap request/respons |
| Access / refresh token | Kartu akses berumur pendek / kartu untuk memperpanjangnya |
| SecureStore | Penyimpanan terenkripsi milik sistem operasi (Keychain/Keystore) |
| Idempotency-Key | ID unik per aksi bayar supaya request ganda tidak memotong saldo dua kali |
| Mock | Tiruan backend yang jalan di dalam HP |
| Feature flag | Saklar untuk menyembunyikan/menampilkan fitur tanpa menghapus kodenya |
| Intent | Maksud pesan user yang dikenali NARA, mis. `TRANSFER`, `SPENDING_ANOMALY` |

---

Dokumen terkait:
- Arsitektur & spesifikasi fitur: [02_ARCHITECTURE_AND_MVP_SPECS.md](../docs/02_ARCHITECTURE_AND_MVP_SPECS.md)
- Kontrak API: [nara-services/docs/API_CONTRACT.md](../nara-services/docs/API_CONTRACT.md)
- Login biometrik: [13_BIOMETRIC_AUTH_GUIDE.md](../docs/13_BIOMETRIC_AUTH_GUIDE.md)
- Maskot NARA: [05_MASCOT_IMPLEMENTATION_GUIDE.md](../docs/05_MASCOT_IMPLEMENTATION_GUIDE.md)
- Aturan coding mobile: [nara/AGENTS.md](./AGENTS.md)
