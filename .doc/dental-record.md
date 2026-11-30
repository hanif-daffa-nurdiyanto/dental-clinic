# Dental record dan tooth chart (M21)

## Data dan ownership

`GET /api/dental-record` mengembalikan chart, aggregate status, jumlah visit/treatment/file/prescription, latest visit dan timezone. `GET /api/dental-record/history` menerima tab treatments/files/prescriptions, page dan pageSize (default 10, max 50). Stable order memakai tanggal turun dengan ID tie-breaker; halaman berlebih dijepit ke halaman terakhir. UI menampilkan lima item per halaman dan reset halaman saat berpindah tab.

`GET /api/dental-record/teeth/[number]` memvalidasi FDI 11–18/21–28/31–38/41–48 dan menerima page/pageSize yang sama. Status/note serta history berasal dari tooth pasien sesi. Posisi yang belum tercatat mengembalikan status null dan history kosong; bukan healthy. Riwayat terurut tanggal/ID serta membawa author snapshot, status dan tanda synthetic dari visit.

`GET /api/dental-record/files/[id]` dan `/prescriptions/[id]` memeriksa record dan parent visit terhadap patient/clinic sesi. Foreign/missing ID memberikan 404 identik. Seluruh endpoint memerlukan requirePortalPatient, strict query dan private/no-store. Query patientId/clinicId tambahan ditolak. Read memakai RepeatableRead; query transaksi berjalan sequential.

DTO file hanya membawa metadata yang diperlukan: label, kategori, MIME, ukuran bila ada, tanggal, author, synthetic flag, hasStoredFile dan downloadable=false. Storage key/checksum tidak dikirim. M23 masih diperlukan untuk actual download terotorisasi; tidak membuat URL publik atau tombol download yang mengklaim file tersedia. Prescription menampilkan instruksi tersimpan milik pasien, dengan label synthetic dari M20 tetap terlihat.

## Tampilan

Chart menampilkan 32 posisi FDI dengan legend/count dari DB. Missing, filling, watch dan status lain menggunakan icon yang sudah ada. Not recorded memakai posisi redup dan label eksplisit; chart kosong tetap menampilkan 32 posisi unrecorded, tanpa menganggap semuanya healthy. Selected tooth, note, history dan empty state aktual menggantikan fixture khusus tooth 36 serta saran klinis hardcoded.

Query TanStack berscope user/session/workspace/patient, dengan key terpisah untuk overview, tab/page dan tooth/page; stale 60 detik, cancellation signal, skeleton, error/retry dan empty state. Perubahan selected tooth mereset halaman riwayat. Tab mendukung keyboard Arrow/Home/End. Overview latest visit/author memakai DB/timezone klinik, tanpa tanggal/nama pasien fixture.

Treatment list menampilkan tanggal visit, dokter snapshot, tooth/whole visit, quantity dan biaya minor units/currency aktual. View membuka detail item DB. Tidak menautkan ID DB ke visit summary fixture; summary aktual berikutnya M22. Tab file/resep memuat entry yang benar, detail metadata/instruksi dan synthetic indicator. Print current view mencetak tampilan saat ini; full-record PDF M24 dan file storage/download M23 belum aktif. Tidak menawarkan preview export seolah full clinic record.

## Validasi

```sh
DB_MAINTENANCE_ENABLED=true bun run test:dental:record
```

Check membuat dua workspace sintetis dan membersihkannya. Meliputi chart 32/status/count (25 healthy, 3 filling, 2 watch, 2 missing), selected tooth/history, pagination unik dan clamp, tab counts, metadata/Rx readback, tidak ada storage key, auth/input limits, foreign/missing 404, isolasi history serta empty chart/status null setelah graph klinis workspace uji kedua dikosongkan.

Browser localhost:3000 pengguna lulus untuk chart/legend, select tooth 26/history dan tooth 11/no history, empat treatment/modal DB, file metadata-only, resep contoh, refresh, mobile chart/table tanpa overflow/page error, foreign metadata 404 dan empty chart 32 unrecorded. TypeScript, scoped lint dan diff check lulus. Tidak menjalankan full build, migration/seed ulang atau membuat/merestart server. Data pengujian dibersihkan.

Berikutnya M22 — Visit summary dan rincian pembayaran. M13 tetap ditunda; Home aggregate mengikuti M31.
