# M13 — Forgot/reset password melalui Resend

M09 tetap fondasi auth yang sudah selesai. M13 menghubungkan Forgot password → Check your email → password baru melalui token native Better Auth. Transport memakai Resend sesuai permintaan pengguna, menggantikan rencana SMTP. Konfigurasi server: `RESEND_API_KEY` dan `RESEND_FROM_EMAIL`; key tidak diberikan ke client. Domain `sonic.hanifdaffa.my.id` terkonfirmasi verified melalui GET domain Resend. Sender di `.env.local`: `ToothTrackr <noreply@sonic.hanifdaffa.my.id>`.

## Request dan token

POST `/api/password-reset/request` menerima email tanpa redirect URL dari caller, memvalidasi Origin, dan mengembalikan tanggapan generik untuk akun ada/tidak ada. HTTP endpoint native request-password-reset dinonaktifkan; wrapper memanggil API internal native. Cooldown email 60 detik, maksimum 3 request/jam/email dan 10/15 menit/IP disimpan dengan identitas HMAC, bukan email/IP plaintext dalam rate records. Konfigurasi tidak tersedia menghasilkan status unavailable tanpa lookup akun.

Token berlaku 30 menit dan sekali pakai. Halaman reset memakai Suspense untuk searchParams, referrer no-referrer dan noindex. Password memakai kontrak registrasi; login tetap hanya memerlukan input tidak kosong. Reset berhasil mencabut semua sesi, membatalkan link reset lain, menghapus URL pesan tersimpan dan menuju halaman selesai tanpa token. Akun Google-only dapat menambahkan credential password lewat inbox yang dikuasainya; setelah itu export berbasis verifyPassword tersedia. Ini tidak menambahkan provider reauthentication atau M26 change password.

## Outbox dan pengiriman

Migration `20261201050000_auth_mail` menambahkan AuthEmail privat. Request normal membuat PENDING; Next `after` menjalankan batch sesudah respons. Worker memakai lease/row lock, maksimum 5 percobaan, backoff, compare-and-set status dan idempotency key stabil per pesan. Waktu eligibility/expiry memakai waktu aplikasi yang sama dengan native token. URL dibuang saat diterima provider, kedaluwarsa atau password direset. Error hanya menyimpan kode terkontrol, tanpa payload/token.

ACCEPTED berarti provider menerima request, bukan bukti masuk inbox. Tidak ada delivery webhook. Retry development dapat diproses melalui `DB_MAINTENANCE_ENABLED=true bun run auth:mail:send` pada target yang lolos guard. Scheduler production/retensi metadata perlu M34; reminder M29 terpisah. Email tidak memuat data klinis.

Mode demo tidak mengirim email. Link hanya tersedia bagi pemilik signed entry/session sendiri; anonymous, principal lain, template dan workspace tidak aktif ditolak. Cleanup demo menghapus pesan miliknya. Reset mencabut sesi sehingga pengunjung dapat memulai demo baru; resume workspace lama setelah reset tidak dijanjikan. M25 verifikasi perubahan email normal tetap belum dihubungkan ke transport ini.

## Validasi dan batas

- Migration diterapkan guarded dan Prisma client digenerate.
- Integrasi normal lulus: tanggapan generik, throttle, native bypass ditutup, mock provider gagal/retry/idempotency/URL purge, password lemah ditolak, sesi dicabut, password lama ditolak, token terpakai/kedaluwarsa ditolak, serta setup password akun tanpa credential.
- Integrasi demo lulus: isolasi dua principal, foreign/anonymous ditolak, provider send nol dan native reset berhasil. Data uji dibersihkan.
- Browser memakai localhost:3000 milik pengguna: forgot/check-email/countdown/reset/complete, revocation, login password baru dan mobile lulus. Transport request uji memakai outbox demo terisolasi; tidak mengirim email riil.
- TypeScript, scoped lint dan diff check; tanpa full build atau membuat/merestart dev server.
- Pengiriman email riil/inbox belum diuji. Pengguna memilih mengujinya nanti; tidak menandai delivery berhasil.

Referensi: [Resend send-email](https://resend.com/docs/api-reference/emails/send-email) dan [idempotency keys](https://resend.com/docs/dashboard/emails/idempotency-keys).
