# List/detail appointment dan export (M16)

## Data dan otorisasi

`GET /api/appointments` menerima filter, date opsional, page dan pageSize. Scope patient/clinic/workspace selalu berasal dari `requirePortalPatient`; parameter identitas tambahan ditolak. Response private/no-store berisi summary minimal, count seluruh status dalam tanggal yang difilter, pagination, server asOf/today dan next appointment global pasien.

Filter menggunakan waktu server:

- All: semua status.
- Upcoming: CONFIRMED dengan startsAt belum lewat.
- Past (`completed` pada API/tab): COMPLETED, NO_SHOW, serta CONFIRMED yang waktu mulainya sudah lewat. UI memberi label Confirmed · elapsed pada yang terakhir, tanpa mengubah status DB menjadi completed/no-show.
- Cancelled: CANCELLED.

Tanggal difilter sebagai hari lokal clinic dengan UTC interval setengah terbuka. All mengurutkan upcoming terdekat dahulu, kemudian history dari tanggal terbaru; filter Upcoming ascending dan filter lain descending. ID menjadi tie-breaker. Default page size 10, maksimum 50, page maksimum 10000; page yang melampaui hasil dijepit ke halaman terakhir. Count/data/next memakai snapshot RepeatableRead, dengan read sequential pada transaksi agar tidak mengantre query paralel di koneksi pg yang sama.

`GET /api/appointments/[appointment-id]` dan page detail memfilter ID sekaligus patientId/clinicId. ID tidak ada dan ID milik pasien lain sama-sama 404 dengan pesan identik, sehingga keberadaan record pasien lain tidak dapat dipetakan. Detail memuat snapshot booking, policy cutoff aktual, notes/reminder dan timeline event DB; bukan timeline/email terkirim fixture.

## UI dan navigasi

List memakai TanStack query key berscope/filter/page (stale 30 detik), status/count server, date filter, loading/error/empty dan pagination. Sidebar upcoming count menggunakan query yang sama dengan page All pertama sehingga cache/dedup bekerja; angka hardcoded 1 dihapus. Kalender memakai tanggal lokal server dan next booking actual, bukan month/date fixture.

Detail route tidak lagi memakai generateStaticParams dari fixture IDs. Params, session dan data dibaca di bawah Suspense/loading boundary. Server memeriksa akses sebelum mengirim DTO dan menjalankan notFound untuk record asing/tidak ditemukan. Client detail memakai DTO awal yang terotorisasi serta query refresh sendiri, dengan server asOf untuk label waktu. Identity/DTO booking mapper dipakai ulang dengan create M15.

Tombol View appointment di confirmation menuju ID DB actual dan bertahan setelah refresh. List completed tidak membuka visit summary fixture seolah terhubung ke record klinis. Cancel/reschedule actual berikutnya M17/M18; tombol preview lama tidak ditempelkan pada data DB baru. CTA appointment/reschedule generik dari Home diarahkan ke list terotorisasi, menggantikan fixture ID yang kini tidak valid. Isi aggregate Home tetap M31.

## Ekspor

`GET /api/appointments/export` memakai scope dan filter/date yang sama, tanpa pagination agar bukan hanya halaman saat ini. CSV menyertakan reference, layanan, tanggal/waktu/timezone clinic, dokter, status DB, price type/minor units/currency; notes/identitas pasien lain tidak diekspor. Cell dikutip/di-escape dan awalan formula spreadsheet dinetralkan. Ekspor lebih dari 10000 record menghasilkan 413 dan meminta filter lebih sempit; tidak ada truncation diam-diam. Header private/no-store, attachment CSV UTF-8 dan nosniff.

Kalender pada detail memakai startsAt/endsAt UTC serta UID actual appointment melalui helper M15, hanya dari DTO own-record yang terotorisasi. Tidak menggunakan fixed timezone/UID preview.

## Validasi

```sh
DB_MAINTENANCE_ENABLED=true bun run test:appointments
```

Check membutuhkan mode demo aktif untuk membuat dua workspace sintetis sementara dan membersihkannya. Memeriksa status/count/no-show, pagination unik, booking M15 muncul pada list/detail, filter clinic-date, scope/limit input, 404 identik untuk foreign/missing ID, CSV formula protection serta export yang tidak berisi reference workspace lain.

Browser pada localhost:3000 pengguna memverifikasi create → confirmation → detail → refresh, calendar UTC actual, list 11 record dengan dua halaman, filter Past/No-show/Cancelled, CSV, date empty/reset, mobile tanpa overflow dan detail foreign 404 tanpa data record. Tidak ada page error. Lint/scoped TypeScript lulus; tidak melakukan full build, migration, seed atau restart server. Friksi selector test terhadap DOM halaman lama yang disimpan router ditangani dengan membatasi selector ke main aktif; bukan bug aplikasi.

M13 tetap ditunda. Berikutnya M17 untuk cancel persisten, lalu M18 untuk reschedule. Aggregate Home dan clinical record mengikuti milestone masing-masing.
