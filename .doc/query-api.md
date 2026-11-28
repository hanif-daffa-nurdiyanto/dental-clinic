# TanStack Query dan kontrak API — M03

## Provider dan scope

Root layout memakai `AuthQueryProvider` dari public client entry module auth. Better Auth mengamati session; shared `QueryProvider` membuat QueryClient stabil untuk scope user/session yang sama, dan mengganti client saat identitas berubah. Shared layer tidak mengimpor domain auth.

Scope berisi user ID, session ID publik, dan workspace ID. Tidak ada cookie token/password pada query key. Workspace masih null sampai implementasi M07; ini belum merupakan isolasi demo backend.

Saat scope hilang/berubah, client lama dibatalkan dan dibersihkan, termasuk mutation cache. Cleanup menunda satu microtask dengan generation guard agar simulasi effect remount React Strict Mode tidak membersihkan client yang masih aktif. Tidak ada query persistence/localStorage.

`shared/query/server-query-client.ts` menyediakan `getRequestQueryClient`, memakai React cache yang berscope request RSC. Jangan menggantinya dengan singleton server global. Untuk SSR berikutnya, prefetch service langsung, gunakan key yang sama dan HydrationBoundary di bawah provider yang sesuai; jangan HTTP-fetch aplikasi sendiri dari server. Belum ada prefetch data pasien di root layout karena root tidak membaca session request pada M03.

## Endpoint me

`GET /api/me` memerlukan session, dengan envelope:

```ts
{ data: { user, session: { id, expiresAt }, workspaceId, patient } }
```

User DTO terbatas pada id/name/email/emailVerified/image. Patient dapat null untuk akun yang belum memiliki profil. Patient yang ada selalu dipilih dari user session; patientId pada URL/body tidak menentukan identitas. Pasien/klinik nonaktif ditolak 403.

Token session, hash password, account OAuth token, serta env tidak masuk DTO. Response sukses maupun error memakai `Cache-Control: private, no-store` dan `Vary: Cookie`.

`getMe` adalah service server module auth; Route Handler hanya memanggil service dan mapper response. Public entry dipisah menjadi `modules/auth/client.ts` dan `modules/auth/server.ts` agar kode server-only tidak masuk bundle client.

## Fetcher dan error

`shared/api/fetch-api.ts` menerima path same-origin `/api/...`, schema Zod output, signal, method dan body opsional. Request memakai credentials same-origin, no-store, dan tidak mengikuti redirect. Envelope dan payload divalidasi sebelum dikembalikan sebagai typed data.

Error envelope:

```ts
{ error: { code: string, message: string, fieldErrors?: Record<string, string[]> } }
```

- 401: session tidak valid; clear cache dan refresh state session. Redirect/proteksi portal penuh tetap M09 agar halaman auth publik tidak mengalami redirect loop.
- 403: tidak mempunyai akses pasien/klinik.
- 422: input gagal validasi melalui `parseInput`; hanya path field dan pesan generik dikembalikan.
- 500: kegagalan internal dengan pesan generik, tanpa stack/query/credential.
- Payload sukses tidak sesuai schema menjadi `ApiError` INVALID_RESPONSE; HTML/debug response tidak dipantulkan ke pengguna.

Query GET hanya retry sekali untuk gangguan jaringan/5xx yang sesuai. 401/403/422, kesalahan path, dan invalid response tidak di-retry. Mutation retry dinonaktifkan; booking idempotency tetap pekerjaan M15.

## Query yang tersedia

- `meQueryOptions(scope)` dan `useMe()` dapat dipakai modul client. Pada scope anonim, query memakai skipToken dan tidak membuat request privat.
- Bootstrap `/me` hanya berjalan setelah session auth terdeteksi; me dicache 1 menit.
- Response `/me` diperiksa kembali terhadap user/session/workspace key. Bila sesi cookie sudah berganti saat request berlangsung, hasil tidak diterima sebagai data scope lama dan session diperbarui.
- Key factory menyediakan prefix session/patient, resource+filters, catalog, dan availability. Semua query pasien berikutnya harus memakai scope/patient ID; jangan memasukkan password, token, atau isi catatan klinis sebagai key/filter.
- Stale time awal: catalog 5 menit; profil/record 1 menit; appointment/Home 30 detik; availability/notifikasi 15 detik. Definisi terpusat di `query-keys.ts`; query fitur akan memakai nilai terkait pada milestone masing-masing.

## Logout dan batas integrasi

`LogoutButton` dipakai sidebar desktop/mobile dan Settings. Tombol membatalkan/clear query sebelum signout, memanggil Better Auth, membersihkan kembali setelah berhasil, lalu menuju login dengan router refresh. Kegagalan signout ditampilkan tanpa klaim sukses.

Ini integrasi logout minimal yang diperlukan untuk kriteria cache M03. Form login/register masih preview sampai milestone terkait; route portal belum diproteksi M09. Jangan menganggap M03 sudah mengubah seluruh fixture menjadi DB atau membuat mode demo backend.

## Pemeriksaan

```bash
bun run test:query
DB_MAINTENANCE_ENABLED=true bun run test:auth
```

`test:query` tidak mengakses DB: memeriksa reuse cache, isolasi client, pembatalan in-flight, pembersihan 401, retry, serta validasi fetcher. `test:auth` memverifikasi juga service/Route Handler `/me` menggunakan record development sintetis yang dibersihkan setelah pengujian; guard target tetap wajib.

Pemeriksaan browser M03: satu completed fetch `/me` saat session aktif; navigasi Home → My appointments memakai cache tanpa fetch tambahan. Log out menuju login dan akses `/me` kemudian ditolak 401. Tidak ada error JavaScript; record uji dibersihkan.

Referensi: [TanStack Advanced SSR](https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr), [Query keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys), dokumentasi Next.js lokal untuk Server/Client Components dan Route Handlers.

## Perubahan M07

`/me` kini mengembalikan workspace demo aktual. Bootstrap memakai `queryKeys.workspace(scope)` untuk discovery terpisah dari key `me`, dengan validasi identitas user/session; context query fitur tetap null sampai discovery selesai. Pergantian workspace meremount client scope sehingga data lama dibatalkan/dibersihkan. Query `me` biasa tetap memvalidasi workspace penuh. Panduan reset dan batas integrasi tersedia di [demo-workspaces.md](demo-workspaces.md).
