# Storage privat dan foto akun (M23)

## Konfigurasi

Adapter server-only mendukung filesystem privat development dan S3-compatible. STORAGE_DRIVER dapat diisi filesystem atau s3; jika kosong, S3_ENDPOINT memilih s3, selain itu filesystem. Production menolak filesystem agar tidak bergantung disk ephemeral. Filesystem default .data/private di luar public, diabaikan Git, direktori/file dibuat dengan permission 0700/0600. Root di bawah public dan key traversal ditolak.

Env S3: S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_REGION opsional dan S3_FORCE_PATH_STYLE (default true). Region default auto untuk R2, us-east-1 untuk lainnya. Provider pengguna mengembalikan expected region garage, sehingga S3_REGION=garage ditambahkan ke .env.local tanpa mengubah credential. Contoh tanpa secret tersedia di .env.example. Nilai endpoint/bucket/credential tidak ditampilkan dalam log atau response.

Bucket harus privat. Probe menggunakan objek sintetis acak, memeriksa put/read/bytes/delete serta anonymous GET ke S3 endpoint harus 403/404; tidak mengubah bucket policy/ACL. Tidak membuat public URL atau mengirim presigned credential ke client. Tetapkan driver/bucket/root yang stabil setelah file disimpan; perpindahan backend memerlukan migrasi objek/metadata yang terencana.

Adapter menggunakan AWS SDK v3 Put/Get/DeleteObject; body read dikonsumsi melalui transformToByteArray ([AWS examples](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/javascript_s3_code_examples.html)). File dibatasi 25 MB untuk bounded proxy response. Foto diproses memakai decoder sharp dengan limitInputPixels/failOn ([sharp constructor](https://sharp.pixelplumbing.com/api-constructor/)); seluruh bytes didecode dan di-encode ulang, bukan mempercayai MIME/extension saja.

## Foto akun

POST /api/account/avatar menerima satu multipart field file setelah Origin dan requirePortalPatient diperiksa. Body dibatasi sebelum formData diparse, foto maksimum 5 MB, format JPEG/PNG/WebP dari signature bytes harus cocok dengan MIME, non-animated dan maksimum 16 MP. Decoder menolak data rusak. Output diorientasi ulang, dipotong maksimum 512×512 dan di-encode WebP tanpa metadata asal. Nama file user tidak digunakan; object key acak dibatasi avatars/clinicId/patientId/UUID.webp.

AccountAvatar menyimpan user/patient/clinic dengan composite FK kepemilikan, version UUID, private key, ukuran/checksum. Sesudah put berhasil, transaksi owner lock memeriksa scope/resource kembali lalu mengganti avatar dan user.image dengan URL API own-account berversi. Tidak mengembalikan key atau URL bucket. Penggantian menjadwalkan objek lama di StorageDeletion dan mencoba cleanup setelah commit; DB failure menjadwalkan kompensasi tanpa menghapus objek yang mungkin telah committed.

GET /api/account/avatar/metadata mengembalikan URL/version milik sesi. GET /api/account/avatar?v=UUID memeriksa owner/clinic/patient, version dan key namespace, lalu size/checksum sebelum mengirim WebP private/no-store. Version orang lain/stale menghasilkan 404; tanpa sesi 401. Header shared/avatar memakai URL privat unoptimized agar image optimizer tidak membuat salinan publik/cache lintas sesi.

Settings memiliki flow upload terpisah dari Personal details preview. Tombol/input menunggu scope dan metadata siap; upload pending mempunyai guard in-flight dan tidak auto retry. UI menunggu respons sebelum mengubah foto, mempertahankan foto terakhir saat gagal dan menyediakan Reload saved photo untuk hasil jaringan yang tidak pasti. TanStack avatar/me query diinvalidasi setelah sukses; foto bertahan setelah refresh dan tampil pada header. Field personal details/reminders/security masih mengikuti milestone masing-masing.

## File medis

GET /api/dental-record/files/[id]/download memeriksa session serta record/parent visit terhadap patient/clinic. Key harus dalam medical/clinicId/patientId/nama-acak dengan extension yang diizinkan. Setelah bytes diambil, server memeriksa size, SHA-256 dan signature PDF/JPEG/PNG/WebP terhadap metadata. Missing/foreign/mismatched data gagal tanpa file; provider error disamarkan sebagai storage unavailable.

Response attachment memakai nama aman dari ID, MIME terverifikasi, private/no-store/Vary Cookie, nosniff, CSP sandbox dan same-origin resource policy. Tidak ada file pasien di public, storage key/checksum pada DTO atau URL bucket di browser. Endpoint pasien untuk menulis medical record/file tidak ditambahkan. Ingest klinis tepercaya mendatang harus memvalidasi bytes lalu menyimpan key/size/checksum secara konsisten.

Metadata/downloadable dan tombol Download file pada record list/dialog/visit summary aktif hanya jika key/metadata/namespace sesuai. Seed metadata-only tetap tanpa download; M32 akan melengkapi asset sintetis. PDF summary/receipt/agreement generation tetap M24.

## Lifecycle dan cleanup

StorageDeletion adalah antrean independen dari graph pasien. Demo reset/expiry cleanup menandai key avatar/file untuk dihapus, menghapus metadata sebelum patient graph dan membersihkan user.image own-avatar. Tidak melakukan operasi jaringan di dalam transaksi delete/reset. Worker memeriksa tidak ada referensi avatar/medicalFile sebelum menghapus; failure tetap di antrean untuk dicoba lagi. Object key tidak pernah dipakai ulang.

Cleanup umum memakai grace 5 menit untuk request dengan hasil commit tidak pasti dan batch maksimum 50. Penggantian avatar yang sudah committed bisa membersihkan key lama langsung. Menjalankan command berulang sampai pending habis dapat dilakukan pada development:

```sh
DB_MAINTENANCE_ENABLED=true bun run storage:cleanup
```

Scheduler produksi belum dipasang otomatis; integrasi trusted worker dengan cleanupStoredObjects mengikuti runbook deployment. Crash proses sesudah object put tetapi sebelum metadata/queue tercatat masih memerlukan rekonsiliasi orphan saat operasi produksi; ini bukan transaksi lintas S3/PostgreSQL. Tidak mengklaim semua kegagalan proses dapat dibersihkan otomatis.

## Migrasi dan validasi

Migration additive 20261130030000_private_avatar menambah avatar/queue; 20261130031000_private_file_path_check memperbaiki grouping regex CHECK file metadata yang baru terpicu ketika key penuh diisi. Prisma client di-generate dan migration diterapkan pada development dengan maintenance guard, tanpa reset database.

```sh
bun run test:storage
STORAGE_DRIVER=filesystem bun run test:storage
DB_MAINTENANCE_ENABLED=true bun run test:private:files
STORAGE_DRIVER=filesystem DB_MAINTENANCE_ENABLED=true bun run test:private:files
```

Kedua adapter lulus put/read/delete dan traversal rejection; S3 anonymous probe ditolak. Integration lulus auth/Origin, fake bytes/MIME/oversize, output WebP, persist/readback, replacement cleanup, foreign/stale avatar URL, actual medical attachment bytes, checksum rejection dan metadata downloadable. Browser localhost:3000 lulus S3 upload/save/refresh/header photo, actual file download, foreign/unauth denial dan mobile settings. Bootstrap readiness dan asynchronous image loading diperhitungkan dalam UI/test. Data/objek sintetis dan diagnostik sementara dibersihkan.

TypeScript, scoped lint dan diff check lulus. Tidak menjalankan full build atau membuat/merestart server. Berikutnya M24 — PDF, receipt dan agreement download; M13 tetap ditunda.

M32 menambah contoh PNG generated yang hanya tersedia pada workspace demo melalui route privat yang sama. Contoh ini tidak menyimpan object key atau menyatakan gambar pasien; DTO generatedExample terpisah dari hasStoredFile. Detail dan preset: `.doc/demo-assets.md`.
