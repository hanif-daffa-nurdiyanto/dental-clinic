# Schema dan seeder klinis (M20)

## Model dan batas akses

Modul klinis menyimpan VisitSummary, ToothRecord, ToothHistory, ClinicalTreatment, Prescription, MedicalFile, ClinicalPayment, ClinicalReceipt dan ClinicalAudit. Visit menunjuk appointment dengan composite FK appointment/patient/clinic; child records menunjuk visit dengan patient/clinic yang sama. Tooth history/treatment juga dibatasi ke tooth milik pasien/clinic tersebut. FDI permanent dentition dibatasi ke kuadran 1–4, posisi 1–8, unik per pasien.

Visit memiliki deskripsi, catatan, aftercare, occurredAt, authorName snapshot, version, source dan consentSource/consentVersion. ClinicalAudit terhubung ke visit/version sebagai pointer provenance. Seeder merekam sumber sintetis, bukan mengatasnamakan login dokter atau signature pasien. Consent seed diberi `DEMO_FIXTURE — not evidence of patient consent` dan versi `synthetic-clinical-v1`: signature onboarding template terjadi setelah beberapa appointment historis, sehingga tidak dipalsukan sebagai bukti persetujuan untuk tindakan sebelumnya. Integrasi consent tindakan nyata dan workflow clinician berada di luar endpoint portal pasien ini.

Tidak menambahkan endpoint pasien untuk membuat/mengubah catatan dokter, resep, payment, receipt atau audit. Read ownership akan ditambahkan bersama M21/M22; saat ini UI dental record/visit summary lama masih preview, belum membaca model baru.

## Konsistensi biaya dan provenance

Treatment menyimpan quantity, unitPriceMinor dan amountMinor. Check database memastikan amount = quantity × unit price, nilai nonnegatif serta format currency. Deferred constraint pada visit/treatment/payment/receipt/audit memeriksa pada akhir transaksi:

- Visit hanya berasal dari appointment COMPLETED dan memiliki audit untuk version terkini.
- Total treatment sama dengan visit.totalMinor.
- Payment menggunakan currency visit; jumlah SETTLED tidak melebihi tagihan. PENDING/VOIDED bukan pembayaran lunas.
- Receipt hanya untuk payment SETTLED, jumlah/currency identik dan issuedAt tidak sebelum settledAt.

Appointment dengan summary tidak dapat diubah keluar dari COMPLETED. Deferred checks memungkinkan parent/child ditulis atau dihapus atomik. Composite FK mencegah child record dipindahkan ke pasien/workspace lain.

File menyimpan metadata dan opsi storageKey/byteSize/checksum; metadata-only harus semuanya null. File tersedia memerlukan ukuran/checksum valid dan key privat relatif, tanpa URL publik/path traversal. Seed tidak membuat byte/file palsu atau mengklaim download tersedia. Adapter privat, validasi MIME bytes dan download terotorisasi tetap M23.

## Dataset sintetis

Andrea template mendapatkan:

- 32 tooth records: 25 healthy, 3 filling (16/26/46), 2 watch (36/37), 2 missing (18/28).
- Dua visit yang menunjuk appointment completed yang sudah ada; 7 tooth history observations. Restorasi 16/46 adalah baseline sintetis, bukan klaim tindakan tambahan pada visit filling 26.
- Visit filling: dua item PHP 1,500 + PHP 300 = PHP 1,800; payment SETTLED dan satu receipt berlabel sintetis.
- Visit cleaning/examination: PHP 1,200 + PHP 800 = PHP 2,000; payment PENDING, tanpa receipt.
- Empat file metadata-only (before/after dan dua bitewing), satu contoh layout resep yang tegas menyatakan tidak valid untuk dispensing dan tidak meresepkan obat.

Visit/prescription/file/payment/receipt diberi isSynthetic dan source. Notes/chart observations juga menyatakan contoh. Tidak menggunakan Pexels sebagai bukti radiografis/klinis. Pasien template lain tidak diberi riwayat klinis fiktif otomatis.

## Seed, clone dan cleanup

Core seed menjalankan seedClinical setelah bookings. ID seed deterministik; rerun memverifikasi ownership dan mempertahankan existing records/timestamps. Seluruh graph seed dalam transaksi/advisory lock yang sama. Script terpisah tersedia bila core seed sudah ada:

```sh
DB_MAINTENANCE_ENABLED=true bun run db:seed:clinical
```

Demo PORTAL menyalin graph dengan ID/reference receipt baru, remap appointment/tooth/visit/payment, dan menggeser tanggal klinis sesuai delta appointment hasil clone. Hanya sumber sintetis dan file metadata-only yang boleh diclone. REGISTRATION/empty patient tidak mendapatkan clinical records dari pasien lain. Reset/cleanup menghapus child graph klinis sebelum appointment/patient; sumber template dan workspace lain tetap utuh.

Dua migration additive diterapkan di development: `20261130020000_clinical_records` dan `20261130021000_clinical_file_metadata` (menutup celah CHECK PostgreSQL yang menerima ekspresi NULL pada metadata file parsial). Prisma client sudah di-generate. Tidak reset database atau menjalankan dev server baru.

## Validasi

```sh
DB_MAINTENANCE_ENABLED=true bun run test:seed
DB_MAINTENANCE_ENABLED=true bun run test:clinical
```

Dua core seed runs mempertahankan seluruh 136 record termasuk credential hash dan timestamp. Clinical check memverifikasi jumlah/status FDI, completed appointment/visit/date, relasi/audit/totals/receipt, flag sintetis dan file null. Negative writes untuk foreign ownership, nomor gigi invalid, metadata parsial, total biaya salah dan receipt pending ditolak; rollback mempertahankan data lama. Clone/reset dua workspace terisolasi dan cleanup lulus. TypeScript, scoped lint dan diff check lulus; tidak menjalankan full build atau browser UI karena M20 hanya schema/seed.

Berikutnya M21 — Dental record dan tooth chart dari DB. M13 tetap ditunda.
