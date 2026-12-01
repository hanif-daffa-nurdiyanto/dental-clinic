# Asset seeder dan kelengkapan demo (M32)

## Perintah

Pada target development yang lolos maintenance guard:

```sh
DB_MAINTENANCE_ENABLED=true bun run db:migrate
bun run db:generate
DB_MAINTENANCE_ENABLED=true bun run db:seed:assets
DB_MAINTENANCE_ENABLED=true bun run db:seed:demo
```

Core/clinical seed dari milestone sebelumnya harus tersedia. Core seed baru langsung membentuk metadata file sintetis yang mendukung download; seed demo terarah memperbarui metadata legacy template yang eligible tanpa menimpa file tersimpan atau membuat receipt/visit baru. Aplikasi tidak memanggil Pexels saat request biasa. PEXELS_API_KEY dibaca hanya oleh CLI server-side, tidak masuk manifest/browser/log. Perintah asset tidak mengubah DB.

Opsi asset:

```sh
DB_MAINTENANCE_ENABLED=true bun run db:seed:assets --offline
DB_MAINTENANCE_ENABLED=true bun run db:seed:assets --refresh
```

Default menggunakan cache valid tanpa pencarian/unduhan ulang. Offline tetap memakai hasil unduhan yang masih valid, atau ilustrasi lokal. Refresh adalah permintaan eksplisit mencari ulang tiga slot. Slot fallback karena provider gagal mempunyai cooldown 24 jam; gunakan refresh setelah memperbaiki key jika ingin mencoba lebih cepat. Key kosong tidak menyebabkan kegagalan aplikasi.

## Pexels, cache dan attribution

Mengikuti [Pexels API documentation](https://www.pexels.com/api/documentation/): tiga query statis (dua ilustrasi profesional dental dan satu interior), per_page 1. Tidak mengirim nama pasien/dokter/klinik pengguna ke provider. Maksimum tiga search dan tiga download per run; timeout 10 detik per request, batas API JSON128KB, image8MB/16MP. Authorization hanya ke endpoint Pexels API yang konstan; tidak ikut ke CDN gambar. URL API/CDN/source di-allowlist, redirect ditolak. Sharp mengolah WebP kecil tanpa metadata asal.

Manifest `public/demo-assets/manifest.json` menyimpan local path, SHA-256, query/check time dan source/photographer/photo URL. Search result whitelist privat disimpan di `.data/pexels/` yang diabaikan Git, sehingga file hilang bisa diperbaiki tanpa mengulang search. Manifest diganti atomik; lock mencegah dua seeder menulis bersamaan. Setelah crash, periksa proses sebelum menghapus `.data/pexels/seed.lock`. Refresh tidak otomatis menghapus versi file lama yang mungkin masih dipakai deployment/cache sebelumnya.

Tiga WebP dan metadata sumber disiapkan serta diperiksa visual. Run awal: 3 search/3 download; run kedua: 0 search/0 download, reused3. Sumber publik/attribution ikut repo supaya preview tetap tersedia tanpa API. Fallback SVG lokal tetap dibundel. Jika manifest/gambar tidak tersedia, server/component memakai fallback; tidak mengambil gambar baru saat runtime.

Home memakai clinic image/next dentist; booking menampilkan ilustrasi saat preferred dentist dipilih. Asset hanya diberikan pada workspace demo, bukan sebagai foto dokter/klinik normal. UI menyatakan stock photo ilustratif, bukan orang/klinik yang disebut, dan menautkan fotografer serta foto Pexels. Gambar stock tidak digunakan sebagai rekam medis, avatar pasien, X-ray atau bukti tindakan.

## File klinis sintetis

Empat contoh file template bertanda source synthetic-demo-file:v1, MIME image/png dan isSynthetic. Route file privat yang sama menghasilkan PNG bertanda SYNTHETIC DEMO FILE / NOT A PATIENT IMAGE / Not an X-ray, clinical evidence or prescription. Ini demonstrasi download/layout, bukan foto klinis. Tidak mengunggah/mengkloning objek S3 atau menaruh file medis publik; storageKey/size/checksum tetap null untuk contoh generated ini.

DTO membedakan generatedExample dari hasStoredFile. Tombol download tersedia untuk contoh generated hanya dalam workspace demo; metadata-only biasa tetap tidak mengklaim file tersedia. Server memeriksa owner/session/workspace/visit dan source/mime/synthetic flag sebelum membuat PNG. Pasien lain/anonim/ID lama setelah reset ditolak. File tersimpan biasa tetap melalui namespace/size/checksum/MIME M23. Visit dan receipt settled sintetis yang sudah ada tetap dipakai, tidak membuat pembayaran baru.

Demo clone tetap menolak file template yang membawa storage key/non-synthetic. Generated file tidak perlu disalin lintas bucket; label/source/metadata di-clone ke ID milik workspace sendiri. Screenshot/layout example tidak menyertakan identitas pasien atau resep valid.

## Preset dataset

Reset demo login menerima confirm:true dan preset complete/empty/partial. DataPreset tersimpan pada DemoWorkspace dan dibatasi DB CHECK. Reset tetap memakai owner lock, expiry/cooldown 60 detik, confirmation dan Origin/session guard; workspace/cache lama diganti, bukan mengubah pengunjung lain.

- Complete: dua visit, chart32, empat file contoh, prescription layout, settled receipt dan pending payment, appointment statuses serta plan aktual dari template.
- Empty record: tidak ada appointment, clinical record, file, receipt atau plan. Katalog, health/onboarding dan acceptance dipertahankan agar pengguna tetap dapat mencoba booking/health; bukan reset registrasi ke pasien belum onboarding.
- Partial chart: hanya lima posisi tercatat, sisanya27 unrecorded. History untuk posisi yang dibuang dihapus; item treatment yang kehilangan hubungan tooth memakai null tanpa mengubah biaya/visit. Visit/file/receipt/plan tetap dapat dicoba.

Registration demo tetap menggunakan preset complete sesuai skenario onboarding yang sudah ada; backend menolak empty/partial pada skenario REGISTRATION dengan pesan jelas. Preset dipilih pada dialog Reset demo. Tanpa field preset, API mempertahankan preset workspace. Demo lama tidak diisi ulang otomatis; reset/login demo baru mengambil template terbaru.

Migration additive 20261201040000_demo_presets dan generation diterapkan guarded. Cache client Prisma development kini membandingkan public generated scalar-field signature, sehingga penambahan field existing model tidak tertahan oleh singleton lama. Tidak membaca metadata internal Prisma atau menjalankan server baru.

## Validasi

- `bun run test:assets`: offline fallback, provider gagal/cooldown, bounded search/download, attribution, Authorization tidak ikut CDN, cache rerun dan repair tanpa search; memakai transport mock/temp directory tanpa quota provider.
- `DB_MAINTENANCE_ENABLED=true bun run test:demo:completeness`: full visit/receipt/plan/assets, PNG attachment privat, foreign/anonymous denial, empty/partial, reset cooldown, ID lama invalid dan workspace lain tetap utuh. Data sementara dibersihkan.
- Browser localhost:3000 pengguna: attribution/images, image-failure fallback, download PNG asli, reset empty/partial, mobile/no page errors. TypeScript, scoped lint dan diff check lulus. Tidak menjalankan full build atau membuat/merestart dev server.
