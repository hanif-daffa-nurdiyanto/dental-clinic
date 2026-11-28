# Workspace demo (M07)

## Scope dan provisioning

`modules/demo/server.ts` adalah public interface server untuk provisioning, reset, dan repository contoh. Semua fungsi menerima header sesi; tidak menerima user/clinic/workspace pilihan client sebagai scope.

- `createDemoWorkspace(headers)` membutuhkan `MODE_DEMO=true`, session auth valid, dan user DB bertanda `isDemo=true`. Penandaan principal hanya untuk service server; bukan field signup publik.
- Satu principal demo memiliki satu workspace terikat satu session. Principal yang sama pada session kedua ditolak. M08 harus membuat principal unik per pengunjung, bukan membagikan akun seed/login bersama.
- Workspace memiliki clinic privat, patient milik principal, UUID resource baru, salinan dokter/layanan/jadwal/exception, agreement/health/contact Andrea, enam appointment dan event.
- Template dibaca dari DB M06. Anchor tanggal dipindahkan ke tanggal lokal saat workspace dibuat (Asia/Manila), termasuk penyesuaian hari Minggu. Clone tidak menyalin account/password seed. Riwayat agreement template M06 diasumsikan memakai versi aktif; relasi template tidak konsisten membatalkan provisioning atomik.
- Provisioning konkuren dari sesi sama memakai advisory lock per user dan mengembalikan workspace yang sama. Satu workspace per principal membatasi duplikasi resource; pembatasan entry principal publik mengikuti M08.

Model `DemoWorkspace` menyimpan ownerUserId, sessionId, clinicId, expiry, serta waktu reset terakhir. Unique key dan trigger DB memeriksa owner demo, kepemilikan session dan larangan template; ownership tidak dapat dipindahkan. Signout menghapus session dan membuat binding null, sehingga workspace tidak dapat diakses lagi.

## Otorisasi dan template

`requirePatient` kini mengembalikan `sessionId` dan `workspaceId` bersama patient/clinic scope. `requireClinicAccess` menolak template untuk akses pasien, demo di mode nonaktif, binding user/session berbeda, serta workspace kedaluwarsa. User normal tidak bisa mengakses clinic workspace demo.

`getMe` mengirim workspace aktual. Save/load draft onboarding memakai guard clinic yang sama, termasuk sebelum profil pasien dibuat. `getDemoAppointment` memperlihatkan pola repository: ID resource selalu difilter dengan patientId dan clinicId hasil session. ID milik pengunjung lain menghasilkan null.

Service fitur selanjutnya wajib memakai helper ini dan filter scope pada setiap read/write; koneksi Prisma sendiri bukan mekanisme row-level security. Migration tidak memasang PostgreSQL RLS. Tidak ada endpoint publik yang memberi akses tulis raw ke template; seed/maintenance tepercaya tetap dapat membacanya.

## Reset

`POST /api/demo/reset` membutuhkan Origin aplikasi/auth tepercaya, cookie session aktif dan body persis:

```json
{ "confirm": true }
```

Field scope tambahan, confirmation salah dan Origin asing ditolak. Reset hanya menghapus graph workspace milik sesi pemanggil, lalu membuat clone baru dalam satu transaksi. Jika clone gagal, graph lama tetap tersedia. ID workspace/patient/resource berubah; workspace lain dan template tidak disentuh.

Reset memiliki cooldown 60 detik setelah reset pertama (429 dengan Retry-After). Expiry awal dipertahankan, tidak diperpanjang oleh reset. Tombol/dialog konfirmasi UI akan dihubungkan pada M08; endpoint M07 sudah mensyaratkan confirmation eksplisit.

## Cache

Bootstrap `/me` menemukan workspace melalui query discovery tersendiri, divalidasi terhadap user/session. Context scope tetap null sampai discovery selesai; query fitur melalui `useQueryScope` belum aktif pada tahap tersebut. Setelah ID workspace diketahui/berubah, QueryProvider memakai client baru dan membatalkan/membersihkan client lama. Query `useMe` biasa tetap menuntut kecocokan user/session/workspace penuh.

Integrasi reset M08 harus membatalkan/membersihkan query privat sebelum reset, lalu refetch `queryKeys.workspace(scope)` untuk menemukan ID baru. Jangan menjalankan refetch resource scope lama selama reset; jangan mengisi workspace ID dari input pengguna. Discovery dan `me` sengaja memakai key berbeda agar queryFn dengan aturan validasi berbeda tidak saling menimpa.

## Expiry dan cleanup

Expiry adalah nilai lebih awal antara 24 jam dan masa berlaku session. Akses ditolak segera saat expiry/logout, tanpa menunggu cleanup fisik. Cleanup internal menghapus workspace expired, session expired, atau session binding null, termasuk principal demo/account/session yang terkait. Workspace aktif dilewati setelah pemeriksaan ulang di dalam owner lock.

```sh
DB_MAINTENANCE_ENABLED=true bun run demo:cleanup
```

CLI mengikuti guard target database development/test/demo dari M01; default batch 25, batas internal 100. Bukan endpoint publik. Penjadwalan/operasional production belum dipasang; service internal tersedia untuk runner tepercaya pada milestone operasional. Tidak ada setInterval dalam aplikasi Next.js.

## Validasi dan berikutnya

```sh
DB_MAINTENANCE_ENABLED=true bun run test:demo
bun run test:query
```

Check DB memakai principal sintetis sementara dan membersihkannya. Memeriksa dua sesi, resource silang, provisioning konkuren, template, principal normal/session kedua, scope `/me`, reset/confirmation/Origin/cooldown, mode nonaktif, expiry, dan logout cleanup. Pemeriksaan cache mencakup key workspace berbeda dan pembatalan/clear client. Tidak ada browser/build penuh pada M07.

M07 belum menyediakan entry demo publik, prefill login/register, indikator/tombol reset UI, atau integrasi semua halaman ke DB. Hal tersebut mengikuti M08 dan milestone fitur selanjutnya.
