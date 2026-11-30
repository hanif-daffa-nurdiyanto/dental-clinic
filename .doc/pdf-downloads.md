# PDF, receipt dan agreement download (M24)

## Generator dan sumber data

Modul documents menyediakan PDF server berbasis PDFKit dengan renderer reusable, Noto Sans regular/bold berlisensi OFL, layout A4, wrapping, grid gigi, rincian biaya, header/footer berulang dan nomor halaman. Font disertakan di shared/server/pdf/fonts. Renderer menggambar header/footer setelah flow isi selesai agar paragraf panjang tidak mengubah posisi chrome halaman. Pengukuran/wrapping mengikuti [PDFKit text API](https://pdfkit.org/docs/text.html) dan buffering halaman mengikuti [getting started](https://pdfkit.org/docs/getting_started.html).

Dokumen dibuat di memori dari snapshot DB; tidak memotret/mencetak HTML app, membuat public file, atau mengupload salinan PDF pasien ke storage. PDF mencantumkan identitas pasien/nomor pasien, klinik, waktu pembuatan dalam timezone klinik dan label synthetic pada demo/data sintetis.

Endpoint:

- GET /api/documents/record: seluruh dental record yang tercatat, 32 posisi chart (unrecorded tetap eksplisit), tooth notes/history, seluruh visit/treatment, biaya, payment, notes/aftercare, resep dan metadata file.
- GET /api/documents/visits/[id]: visit milik pasien, appointment reference/waktu, tindakan, biaya/balance, notes/aftercare/Rx/metadata dan source/consent provenance.
- GET /api/documents/receipts/[id]: receipt yang benar-benar ada dan menunjuk payment SETTLED; amount/currency harus cocok. Mencakup receipt number/issuedAt/method/amount dan breakdown tagihan/settled/balance. Payment pending atau visit ID tidak menghasilkan receipt baru.
- GET /api/documents/agreements/[id]: ID acceptance milik pasien, bukan ID versi aktif. Dokumen published yang ditunjuk acceptance, version/hash, typed signature, acceptedAt, consents dan status withdrawal berasal dari DB. Tidak membuat signature/certificate atau consent baru.
- GET /api/documents/agreements: metadata semua acceptance pasien untuk daftar download Settings, termasuk versi lama/withdrawn. Tidak bergantung onboarding draft atau dokumen aktif saat ini.

## Ownership dan audit

Setiap endpoint memakai requirePortalPatient dan strict query; target pasien/clinic/workspace tidak dapat diberikan client. Foreign/missing resource sama-sama 404. Receipt memerlukan record dan settled payment yang sesuai; agreement mengikuti immutable published version yang pernah diterima. Semua response attachment PDF memakai private/no-store, Vary Cookie, nosniff, CSP sandbox dan same-origin resource policy.

Read dan generation berjalan di RepeatableRead dengan owner advisory lock dan patient share lock, sehingga reset demo tidak memotong graph di tengah export. Resource active/onboarding/ownership diperiksa kembali. Dokumen tidak keluar jika audit DB gagal. DocumentDownload merekam kind, sourceId/sourceVersion, actor sesi, generatedAt, byte size dan SHA-256; tidak menyimpan isi PDF, note medis atau credential. Audit berarti dokumen berhasil dihasilkan sebelum response, bukan bukti browser selesai menyimpan file. Failed/unauthorized request tidak menambah audit. Demo cleanup menghapus audit sebelum patient graph.

Immediate export dibatasi 100 visits, 5000 baris per jenis child dan 200 halaman. Batas terlampaui menghasilkan 413, tanpa PDF parsial atau truncation diam-diam. Full-record berarti dental data yang tersedia pada snapshot, bukan data pribadi/privacy export M30. Metadata file tidak menggantikan actual image/file bytes M23.

## UI

DownloadPdfButton reusable melakukan fetch same-origin, pending/in-flight guard, validasi response PDF, download blob serta error server yang terlihat. Tidak memakai browser print sebagai pengganti PDF. Print current view/Print summary tetap merupakan aksi terpisah.

Dental record menyediakan Download full record (PDF); summary menyediakan Download summary (PDF). Receipt button hanya tampil untuk receipt aktual. Settings menampilkan daftar agreement yang diterima dengan version/tanggal aktual dan download per acceptance; tidak lagi memakai tanggal fixture atau dialog agreement preview. Daftar request data/security lain tetap milestone masing-masing.

## Validasi

```sh
DB_MAINTENANCE_ENABLED=true bun run test:documents
```

Check membuat dua workspace sintetis lalu membersihkan graph/audit. Memeriksa keempat attachment PDF, content-type/no-store/content-disposition, audit actor/hash/size, auth/input guard dan foreign/missing 404 tanpa audit. Menerbitkan agreement baru pada workspace uji tidak mengganti versi acceptance yang diekspor.

Browser localhost:3000 pengguna lulus unduhan record/summary/receipt/agreement, empat audit, foreign/anonymous denial dan tanpa page error/print-dialog substitution. Tidak membuat atau merestart server.

PDF skill dipakai untuk QA. Sampel synthetic diekstrak dan dirender memakai PDFKit native macOS melalui Swift: record 5 halaman, visit 2, receipt 1, agreement 2. Semua halaman diperiksa lewat contact sheet dan halaman individual, termasuk simbol peso, semua posisi gigi, header/footer/nomor halaman dan acceptance versi lama. Teks versi baru yang belum diterima tidak ada dalam PDF. Sampel paragraf/row panjang lima halaman juga diverifikasi sampai marker akhir. Header-region extraction memastikan tidak ada isi klinis pada area header. QA files berada di /tmp/dental-m24, bukan public/data pasien produksi.

Renderer Python opsional sempat mencoba source build dan dihentikan; memakai native renderer yang tersedia. TypeScript/scoped lint/diff check lulus. Migration additive 20261130040000_document_download diterapkan guarded di development dan Prisma client di-generate. Tidak menjalankan full build atau seed ulang. Packaging font/server runtime pada build deployment tetap diperiksa pada M34.

Berikutnya M25 — Personal details dan reminder preferences. M13 tetap ditunda.
