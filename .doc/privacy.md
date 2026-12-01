# Privacy, data export dan penutupan akun (M30)

## Batas aktivasi

Accepted agreements tetap mengambil acceptance/version aktual dan PDF melalui M24. Export privat aktif untuk pasien portal yang selesai onboarding. Penutupan akun hanya aktif untuk principal demo dengan workspace aktif yang dimiliki sesi tersebut. Mode normal menampilkan alasan dan backend menolak dengan RETENTION_POLICY_REQUIRED; tidak ada flag environment yang melewati kebijakan ini.

Kebijakan retensi klinik live belum disetujui. M30 tidak menetapkan durasi penyimpanan rekam medis atau memberi interpretasi hukum. Aktivasi live membutuhkan kebijakan yang disetujui, alur permintaan/status dan proses operator sesuai kebijakan tersebut; M26/M13 tetap belum dikerjakan. Export memakai API verifyPassword native Better Auth yang sudah tersedia, tanpa membuat token reauthentication sendiri. Akun tanpa credential password kelak memerlukan alur reauthentication provider tersendiri.

## Export privat

GET `/api/privacy/exports` menampilkan maksimal 10 request terbaru dan ketersediaan closure demo. POST menerima hanya UUID requestKey dan password saat ini. Seluruh endpoint memerlukan requirePortalPatient; query/body strict, Origin dipercaya untuk POST. Native verifyPassword memeriksa password tanpa aturan kompleksitas registrasi. Lima kegagalan dalam 15 menit membatasi percobaan berikutnya; audit tidak menyimpan password, token, hash password atau isi klinis.

Request export dibuat synchronously dalam transaksi RepeatableRead dengan owner lock. Retry requestKey yang sama mengembalikan request yang sama; retry konflik DB dibatasi satu kali. Maksimal tiga export baru per 24 jam per pasien. Payload JSON tersimpan privat di DB, bukan file/URL publik. Request READY tetap tersedia setelah refresh dan mempunyai expiry 24 jam.

Snapshot whitelist memuat profil/account publik, preferensi, health/emergency contact, appointments, visits, chart/history/treatments, resep, metadata file, payments/receipts, accepted agreement beserta versi/content yang diterima dan notifikasi. Credential, sesi/auth token, private storage key/checksum dan identitas actor operasional tidak ikut. Binary medical files/account photo terpisah melalui download privat yang sudah tersedia; UI dan scope di JSON menyatakan batas ini. Ini export data portal, bukan salinan otomatis sistem lain milik klinik.

Batas 1000 baris per koleksi atau 2 MB menghasilkan 413 tanpa export parsial; pasien diarahkan meminta bantuan klinik. Canonical serialization membuat byte size/SHA-256 tetap sama sesudah JSONB menyusun ulang key. GET `/api/privacy/exports/[id]` memeriksa owner, status, expiry, ukuran/hash dan mengaudit sebelum mengirim attachment JSON private/no-store/nosniff/CSP sandbox/same-origin. Foreign/missing identik 404, expired 410. Audit download berarti response disiapkan, bukan bukti file berhasil disimpan di perangkat.

Payload expired dibuang secara oportunistik saat pemilik membuka status. `DB_MAINTENANCE_ENABLED=true bun run privacy:cleanup` membuang semua payload expired pada target development yang lolos guard, mempertahankan metadata request/audit dan status EXPIRED. Jadwalkan cleanup pada deployment (M34); akses expired tetap ditolak walaupun cleanup belum berjalan. Tidak mengklaim scheduler sudah terpasang.

## Penutupan demo

POST `/api/privacy/close` membutuhkan UUID requestKey, password saat ini dan confirmation persis CLOSE. Backend memeriksa owner/session/workspace/expiry lagi dalam owner lock. Normal mode tidak diproses. Demo mencatat PrivacyRequest CLOSED_DEMO dan audit, mengisi User.portalClosedAt, menonaktifkan Patient, membuang payload export serta pesan verifikasi demo, dan mencabut SEMUA session user secara atomik. Clinical records/appointments/agreement tidak dihapus oleh aksi closure dan tidak diubah menjadi status pelayanan palsu.

Hook sign-in menolak closed account dengan pesan credential generik; requireSession juga memeriksa flag closed. Trigger session_closed_portal_guard pada PostgreSQL menolak session baru untuk user tertutup dan memakai row lock untuk menyelaraskan login yang sedang berjalan dengan closure/revocation. UI membersihkan cache/cookie via sign-out dan menuju account-closed. Jika respons closure hilang tetapi auth memastikan sesi sudah tiada, UI menyelesaikan sign-out; gangguan jaringan yang belum bisa dikonfirmasi tetap error.

Closure request/status dan audit tetap tersimpan di DB; setelah closure, portal dan export lama tidak dapat diakses. Normal demo TTL/reset/cleanup tetap boleh menghapus graph sintetis beserta request/audit; itu lifecycle demo tersendiri, bukan kebijakan retensi pasien live. Closed account tidak dapat login/reset workspace; pengunjung dapat memulai demo baru dari login.

## Validasi

Migration additive `20261201020000_privacy` dan Prisma generation diterapkan guarded di development. `DB_MAINTENANCE_ENABLED=true bun run test:privacy` memeriksa dua workspace demo serta satu klinik/pasien normal sementara: wrong password/throttling, concurrent idempotent export, whitelist/no secrets, private attachment, expiry/purge, foreign/missing/auth/Origin/input, normal closure disabled, explicit closure/all-session revoke, login dan DB session creation denied, clinical records retained serta audit/request persisted. Data uji dibersihkan.

Browser localhost:3000 pengguna lulus untuk password dialog → JSON download → refresh status, konfirmasi CLOSE, halaman closed, sesi habis/record tetap, mobile tanpa overflow dan tanpa page error. TypeScript, scoped lint dan diff check dijalankan; tidak menjalankan full build atau membuat/merestart dev server.

M31 menambahkan treatment-plan items (judul, posisi, appointment relation dan synthetic flag) ke snapshot export dengan batas koleksi yang sama.

M27: akun Google-only belum memiliki password untuk native verifyPassword. Status kini menyertakan canVerifyPassword; UI menonaktifkan request export dengan alasan sampai tersedia provider reauthentication/set-password. Password users dan unduhan export existing tetap mengikuti aturan sebelumnya.


Update M13 (2026-12-01): batas historis Google-only di atas kini memiliki jalur setup password melalui Forgot password dan inbox email akun. UI privacy menautkan jalur ini; native reset membuat credential bila belum ada, lalu verifyPassword/export dapat digunakan. Provider reauthentication dan M26 tetap belum diimplementasikan. Domain Resend verified dan sender dikonfigurasi; uji inbox riil ditunda oleh pengguna. Detail `.doc/password-reset.md`.
