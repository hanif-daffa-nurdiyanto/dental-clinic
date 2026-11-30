# Visit summary dan pembayaran (M22)

## Route, scope dan data

`/dental-record/[visit-id]` menggantikan route summary fixture. Params berada di bawah Suspense eksplisit dan loading skeleton; PortalPage tetap memeriksa akses/onboarding. Server read memeriksa visit dan appointment COMPLETED dalam patient/clinic/workspace sesi sebelum mengirim DTO. Foreign/missing menghasilkan notFound tanpa data. Return-to login menerima ID visit dinamis yang tervalidasi pola path.

`GET /api/dental-record/visits/[id]` memakai requirePortalPatient, strict empty query dan private/no-store. Foreign/missing ID sama-sama 404 dengan body identik. DTO whitelist tidak membawa patient/clinic scope selector, storage key atau checksum. Client TanStack key scoped patient/session/workspace/visit, initialData server terotorisasi, stale 60 detik, cancellation signal dan refresh error eksplisit.

Read RepeatableRead mengambil visit, appointment snapshot, treatment/tooth, notes/aftercare, file metadata, prescription, payment/receipt dan earliest upcoming CONFIRMED appointment milik pasien. Query transaksi sequential. Tanggal/waktu memakai timezone clinic, reference dari appointment, author dari snapshot visit. aftercare JSON divalidasi sebagai array title/description; data invalid tidak diganti dengan instruksi fiktif.

Dental record list dan item dialog kini menautkan ID visit aktual. Appointment detail menambahkan visitId nullable dari query terotorisasi dan menampilkan link summary hanya jika visit ada. Fixture notifications lama diarahkan ke dental record, bukan ID summary statis yang tidak valid. Aggregate notifications/Home masih milestone tersendiri.

## Pembayaran

Total diambil dari item treatment dan harus sama dengan total visit. `paidMinor` hanya jumlah payment SETTLED; PENDING dan VOIDED tidak mengurangi balance. Status:

- NO_CHARGE untuk total nol.
- PAID untuk total positif yang sudah dibayar penuh.
- PARTIALLY_PAID untuk pembayaran settled sebagian.
- UNPAID bila tagihan positif belum mempunyai pembayaran settled.

Currency payment harus sesuai visit, paid tidak melampaui total. Receipt hanya ditampilkan jika record-nya ada dan payment SETTLED dengan amount/currency yang sama; tidak membuat nomor/tanggal receipt dari total tagihan. Receipt sintetis diberi label bukan bukti pembayaran nyata. Pembayaran sebagian tanpa receipt tetap ditampilkan sebagai partial tanpa menciptakan receipt baru. Transaksi inkonsisten gagal, bukan diklaim Paid.

Seed filling menampilkan total/settled PHP 1,800 dan receipt contoh. Cleaning/examination PHP 2,000 pending, balance PHP 2,000, tanpa receipt. Kedua visit mempunyai judul, tanggal, author, tindakan/file/resep masing-masing.

## UI dan batas integrasi

Summary menampilkan tindakan/tooth/quantity, deskripsi, catatan dokter, aftercare, Rx, biaya/item/paid/balance, daftar payment/status dan receipt aktual. Aside sticky pada kolom kanan. Before/after/X-ray berupa metadata dari visit tersebut: tidak memakai ilustrasi placeholder sebagai foto klinis. State tanpa file/Rx/aftercare/payment/next appointment eksplisit.

Next visit berasal dari booking CONFIRMED terdekat yang masih di masa depan; link memakai appointment ID aktual. Jika kosong, tampil CTA booking. Print summary memakai data yang sedang tampil. PDF summary/receipt M24 dan private file/image download M23 belum diaktifkan; tidak ada tombol unduhan preview yang menyamar sebagai dokumen sah. Tidak membuat/mengubah pembayaran atau mengirim email/SMS.

## Validasi

```sh
DB_MAINTENANCE_ENABLED=true bun run test:visit:summary
bun run test:auth:navigation
```

Integration check memeriksa dua visit berbeda, totals/notes/aftercare/files/Rx, actual receipt, pending/partial/void/no-payment balances, actual next dan no-next setelah cancel, appointment-summary relation, return path, auth/input guard dan foreign/missing 404. Data sintetis dibersihkan.

Browser localhost:3000 lulus untuk list/detail appointment → actual visit route, paid/receipt vs unpaid, before/after metadata tanpa gambar palsu, aftercare/next appointment, refresh, DOM sidebar persisten, mobile tanpa overflow/page error/blocking URL-hook error, serta foreign visit 404 tanpa reference pasien. TypeScript, scoped lint, route typegen dan diff check lulus. Tidak menjalankan full build, migration/seed ulang atau membuat/merestart server.

Berikutnya M23 — Storage file privat dan foto akun. M13 tetap ditunda.
