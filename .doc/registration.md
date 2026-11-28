# Create account dan draft onboarding (M10)

## Klinik registrasi

Sesuai pilihan pemilik proyek, registrasi normal memakai klinik hasil seed **ToothTrackr Dental Clinic**, ID `seed-registration-clinic`. Seeder menambahkan klinik beserta katalog/jadwal/agreement dari fixture yang sama dengan template demo, tanpa menambahkan pasien/account ke klinik ini. Namespace resource berbeda dan create-only upsert mempertahankan data existing. Template `seed-core-clinic` tetap dilindungi untuk workspace pengunjung.

`.env.example` dan `.env.local` lokal memakai `REGISTRATION_CLINIC_ID="seed-registration-clinic"`. Server menolak clinic nonaktif, template, workspace pengunjung, atau konfigurasi yang tidak tersedia sebelum membuat account baru. Scope clinic tidak diterima dari form.

```sh
DB_MAINTENANCE_ENABLED=true bun run db:seed
```

Tidak membutuhkan migration/schema baru. Seed inti kini juga menyiapkan 48 record clinic/catalog/availability/agreement untuk registrasi normal; ringkasan pasien/appointment CLI tetap merujuk template demo M06.

## Endpoint dan alur

`POST /api/onboarding/account` membutuhkan Origin aplikasi/auth tepercaya dan input account dengan expectedVersion nullable. Input strict menolak field tambahan seperti clinicId/userId. Pada mode normal tanpa session, route memanggil handler signup resmi Better Auth; library menangani hashing, pembuatan account/session, dan rate limit signup. Response hanya berisi version/path, tanpa token/password/user auth payload. Cookie auth resmi diteruskan ke browser.

Profile Patient dan OnboardingDraft dibuat/diubah dalam transaksi dengan lock per user. Email berasal dari user auth dan tidak dapat diganti melalui endpoint profile ini. Expected version mencegah stale tab menimpa draft; konflik 409. Patient yang sudah selesai onboarding tidak dapat diedit melalui endpoint ini. AccountData hanya memuat nama, email, DOB dan mobile; password tidak disimpan dalam draft.

Signup dan transaksi profile bukan satu transaksi DB library. Jika signup berhasil tetapi profile gagal (misalnya konflik versi), response gagal tetap meneruskan cookie session, sehingga retry/login dapat menyelesaikan setup account yang sama. Endpoint tidak menghapus account baru atau mencoba membuatnya ulang secara destruktif. Email duplikat diberi 409 dan arahan login.

Dalam mode demo, anonymous normal signup ditolak: form memakai principal hasil entry M08, sign-in/activate workspace REGISTRATION, lalu endpoint profile yang sama menyimpan perubahan nama/mobile/DOB pada workspace sendiri. Email/password generated tetap untuk identitas demo; profile bisa diedit saat onboarding. Session normal yang sudah ada tetap bisa melanjutkan profilnya meskipun flag demo aktif.

`GET /api/onboarding/draft` memakai session/clinic/workspace guard dan hanya memberi DTO account, stage dan version milik user. Query parameter identitas diabaikan sebagai scope. Provider auth memuatnya lewat TanStack Query dengan key user/session/workspace; profile existing tampil kembali setelah refresh/Back/login ulang, tanpa password field saat sudah authenticated. Form menyediakan link resume sesuai status onboarding DB. Response private/no-store.

## Validasi

- Nama trim dan whitespace berulang dirapikan; maksimal 100 karakter.
- Email trim/lowercase, format valid dan maksimal 254 karakter.
- Nomor internasional dinormalisasi dengan membuang spasi/tanda kurung/dash dan harus E.164; nomor lokal PH `09xxxxxxxxx` dikonversi menjadi `+639xxxxxxxxx`.
- DOB berupa tanggal kalender ISO nyata, dari 1900 sampai tanggal UTC saat validasi; tanggal mustahil/future ditolak. Database menyimpan date, bukan waktu kunjungan.
- Password **akun baru** 8–128 karakter, minimal satu angka dan satu simbol. Kontrak sama digunakan UI dan route, serta hook signup Better Auth agar endpoint signup langsung tidak melewati aturan ini.
- Password **login** hanya wajib tidak kosong di UI. Tidak ada minLength/pattern atau trimming password pada form login. Credential pendek tetap dikirim ke authenticator untuk dicocokkan dengan hash; validasi signup tidak dipakai pada sign-in.

## Pemeriksaan dan berikutnya

```sh
DB_MAINTENANCE_ENABLED=true bun run test:registration
```

Check memakai account sementara, lalu menghapusnya: signup normal nyata, email duplikat, hash/credential exclusion, normalisasi, DOB/mobile/password invalid, Origin/field scope, update idempotent profile dengan versi, stale conflict, resume setelah logout/login, dan pemulihan profile setelah signup berhasil tetapi draft gagal. Mode demo diubah hanya dalam proses check untuk menguji alur normal; env app tidak diubah.

Browser memeriksa perubahan profile demo tersimpan, refresh/Back memulihkan account, password tidak muncul pada form authenticated/draft, update kedua menaikkan versi, password login satu karakter lolos validasi form dan mencapai error credential authenticator, serta password kosong tetap ditolak browser. Tidak ada page error. Scoped lint dan TypeScript lulus; tidak menjalankan build penuh.

M11 menghubungkan agreement/acceptance dan Save and exit. M12 menghubungkan health answers/finalisasi. M10 tidak menyatakan consent/health preview sudah tersimpan atau status onboarding sudah COMPLETED.
