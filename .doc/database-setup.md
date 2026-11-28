# Database setup — M01

## Konfigurasi

Env existing ada di `.env.local`; file itu tidak diubah oleh M01. `.env.example` hanya template placeholder dan boleh masuk version control. Jangan menimpa `.env.local` dengan template bila credential sudah tersedia.

- `DATABASE_URL`: wajib, PostgreSQL dengan hostname dan nama database.
- `DIRECT_URL`: opsional; koneksi langsung untuk Prisma CLI jika koneksi aplikasi memakai pooler. Jika kosong, CLI memakai DATABASE_URL.
- `DATABASE_POOL_MAX`: default 5, batas 1–20 koneksi per instance. Sesuaikan terhadap kapasitas DB/jumlah instance saat deployment.
- `MODE_DEMO`: true/false, mengabaikan kapitalisasi dan spasi tepi. Default false; belum mengubah UI sampai M08.
- `APP_URL`: default http://localhost:3000.
- `BETTER_AUTH_URL` dan `BETTER_AUTH_SECRET`: kontrak env disiapkan; secret opsional di M01, minimal 32 karakter jika diisi. M02 harus mewajibkannya sebelum auth diaktifkan. Gunakan secret unik melalui generator lokal; jangan memakai credential seed.
- `PEXELS_API_KEY`: opsional di M01, tetap server-side; tidak dipanggil sampai asset seeder.

Env aplikasi diakses melalui `shared/server/env.ts` yang memakai `server-only`. Parser murni di `shared/config/server-env.ts` hanya menerima object input untuk CLI/test; jangan mengoper seluruh env ke komponen client.

CLI memakai `@next/env` dari root proyek sehingga urutan pemuatan `.env*` mengikuti Next.js. Pesan error hanya menyebut nama field, tidak mencetak nilainya. Tidak ada flag NEXT_PUBLIC untuk credential.

## Perintah yang tersedia

```bash
bun install
bun run env:check
bun run db:generate
bun run db:validate
bun run db:check
bun run test:config
```

- `db:generate` menghasilkan client dari schema lokal, tanpa migration atau koneksi DB. Folder `shared/generated/prisma` diabaikan Git/lint; generate kembali setelah install/perubahan schema. Jalankan generate sebelum typecheck/build di CI.
- `db:validate` memeriksa schema tanpa menerapkan perubahan.
- `db:check` menjalankan SELECT 1 dan menghitung tabel publik dalam transaksi READ ONLY, lalu menutup client CLI. Tidak mengembalikan nama database, host, tabel, atau isi pasien ke output. Tidak ada endpoint health publik untuk credential/koneksi DB.
- Script check memiliki connection timeout 5 detik dan batas statement/transaction 10 detik. Error koneksi dicetak generik; periksa konfigurasi jaringan, kredensial, serta TLS melalui tooling lokal jika gagal. Jangan menonaktifkan verifikasi sertifikat untuk melewati error TLS.
- Di aplikasi, client Prisma dibuat sekali dan dipakai ulang; development memakai global singleton untuk menghindari pool baru saat HMR. Tidak disconnect setelah setiap request. CLI melakukan disconnect pada finally.

Prisma client/CLI/adapter dipin pada 7.10.1. Jalur v7 dipilih karena stabil dan sesuai Node 22.21.1 proyek; tidak memakai Prisma 8 release candidate. Node harus memenuhi minimum package engines.

## Target migration dan seeder

Default **unclassified** berarti target belum diidentifikasi sebagai development/demo, sekalipun koneksi berhasil dan database kosong. MODE_DEMO bukan izin maintenance.

Sebelum M02 menerapkan migration pertama, pastikan URL benar-benar menuju database khusus development. Setelah target diverifikasi oleh developer, konfigurasi lokal berikut diperlukan:

```dotenv
DATABASE_TARGET="development"
DB_MAINTENANCE_ENABLED="true"
DB_EXPECTED_DATABASE="nama_database_development_yang_sudah_diverifikasi"
```

Pilihan target: unclassified, development, test, demo, production. Guard maintenance development memerlukan target development/test/demo, opt-in true, NODE_ENV bukan production, dan nama database pada DATABASE_URL serta DIRECT_URL cocok dengan DB_EXPECTED_DATABASE. Nilai aktual tidak ditulis ke log.

`prisma.config.ts` menolak command penulisan Prisma (`migrate dev/reset/deploy/resolve`, `db push/seed/execute`) jika guard gagal. Read-only/generate/validate tidak membutuhkan opt-in. Ini guard CLI development; bukan pengganti otorisasi API aplikasi dan bukan pembatas untuk tool eksternal seperti psql.

Belum ada migration, model domain, atau seeder pada M01. Jangan memakai db push/reset untuk membuat contoh tabel. M02 menambahkan schema identity dan migration pertama; M06 membuat seed idempotent dan harus memanggil guard yang sama. Proses deploy migration production membutuhkan policy deployment terpisah pada milestone yang sesuai; guard development saat ini sengaja menolaknya.

## Validasi M01

Koneksi existing berhasil dalam transaksi read-only; database mempunyai 0 tabel publik pada pemeriksaan M01. Belum ada migration/seed/write yang dijalankan. Klasifikasi target tetap unclassified dan maintenance tetap disabled melalui default, tanpa mengubah file env pengguna.

Referensi: [Prisma v7 config](https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference), [Prisma connection management](https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections), serta dokumentasi Next.js lokal `node_modules/next/dist/docs/01-app/02-guides/environment-variables.md`.

## M02 — Identity dan auth tersedia

Migration `20261128010000_identity_auth` sudah diterapkan pada database lokal yang diverifikasi kosong sebelum migration. Model auth Better Auth (`user`, `session`, `account`, `verification`) terpisah dari `clinic` dan `patient`. Onboarding mempunyai status ACCOUNT_CREATED, AGREEMENT_ACCEPTED, dan COMPLETED.

Setting lokal yang sebelumnya belum tersedia ditambahkan ke `.env.local`: APP_URL, BETTER_AUTH_URL, secret acak 32-byte, DATABASE_TARGET=development, nama target yang sesuai, dan maintenance disabled. Credential DB/Pexels serta flag demo existing dipertahankan. Secret tidak dicetak dan tidak disimpan dalam source control.

```bash
# Opt-in hanya untuk command maintenance pada DB development yang sudah diverifikasi.
DB_MAINTENANCE_ENABLED=true bun run db:migrate
DB_MAINTENANCE_ENABLED=true bun run test:auth
```

`db:migrate` menerapkan migration yang telah disimpan, bukan reset/db push. Tetap gunakan policy deployment terpisah untuk production.

`test:auth` adalah integration check pada DB development/test/demo, bukan seeder. Script membuat user/clinic/patient sintetis ber-ID acak, memeriksa hash password, sign-in/session, profil pasien, expiry dan signout, lalu membersihkan record miliknya. Guard maintenance wajib aktif agar script tidak menulis pada target yang belum diverifikasi.

Auth HTTP tersedia di `/api/auth/[...all]`. Cookie HttpOnly, SameSite=Lax, Secure pada production, lifetime 7 hari dengan update age 1 hari; opsi nonpersistent mengikuti library. Origin dipercaya hanya dari APP_URL/BETTER_AUTH_URL. Cookie cache dimatikan agar pengecekan session membaca DB, termasuk revocation. Rate limiting awal memakai memory store per instance; deployment multi-instance memerlukan strategi bersama pada milestone berikutnya.

`shared/server/session.ts` menyediakan `requireSession` (401 jika invalid) dan `requirePatient` (403 bila profil belum dibuat/pasien atau klinik tidak aktif). Identitas pasien/klinik berasal dari session dan relasi DB, bukan payload client. Profil klinis tidak otomatis dibuat untuk setiap auth user; provisioning pasien merupakan bagian M10/onboarding dan seeder M06.

Email/password auth aktif sebagai fondasi API. UI login/register masih preview sampai milestone integrasinya, dan proteksi route portal dipasang pada M09. Google, verifikasi email, reset password, serta two-step belum dikonfigurasi pada M02. MODE_DEMO tidak melewati pemeriksaan session.

Panggil helper session dalam Route Handler atau Server Component di bawah loading/Suspense boundary. Jangan menggunakan cache global untuk hasil session. Cache Components memakai runtime Node.js default; tidak menambahkan export `runtime` pada auth Route Handler.
