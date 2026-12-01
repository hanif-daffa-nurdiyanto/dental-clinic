# In-app notifications (M28)

## Data dan event

Notification dimiliki Patient melalui composite FK patientId/clinicId. sourceKey unik per pasien, jenis/icon terbatas, isi snapshot, target bertipe appointment/visit/health, createdAt dan readAt nullable. Tidak menyimpan URL bebas. List membentuk URL internal setelah memeriksa target di scope pasien; resource yang tidak tersedia kembali ke halaman daftar yang sesuai.

Publisher server tersedia melalui `modules/notifications/server.ts`. Booking create/reschedule/cancel menerbitkan notifikasi dalam transaksi resource yang sama. sourceKey berisi appointment ID/version/event; retry request yang sudah berhasil tidak menerbitkan ulang atau mengubah readAt. Konflik/rollback resource tidak meninggalkan notifikasi. Notifikasi menampilkan service dan waktu snapshot dalam timezone klinik, sedangkan tautan membuka kondisi resource terkini.

Tidak menambah endpoint admin/penulisan klinis. Seed record/receipt berasal dari visit sintetis aktual; integrasi penulis record/receipt klinis mendatang perlu memanggil publisher dalam transaksi penulis tersebut. Preferensi pengiriman email/SMS tidak mematikan konfirmasi in-app, dan tidak ada email/SMS dikirim (M29).

## API dan cache

GET `/api/notifications?page=1` memakai requirePortalPatient, strict query, batas page 1–10000, 10 item per halaman. Sort createdAt/id descending dan page di-clamp ke halaman tersedia. RepeatableRead menghasilkan list, total, unread count dan snapshot yang konsisten. Response whitelist private/no-store tanpa patient/clinic/sourceKey. Pagination berupa halaman; event baru dapat menggeser batas halaman dan refresh mengambil daftar terbaru.

PATCH menerima `{action:"read",id}` atau `{action:"read-all",through:snapshot}` dengan Origin yang dipercaya. ID pasien/workspace tidak diterima. Mutasi memakai owner lock dan memeriksa pasien aktif kembali. Single read idempotent mempertahankan timestamp pertama; foreign/missing sama-sama 404. Mark-all hanya menyentuh notifikasi sampai snapshot daftar, sehingga event yang masuk kemudian tetap belum dibaca. Timestamp masa depan dibatasi waktu server. Tidak menyediakan aksi unread/delete dari portal.

TanStack key berscope session/workspace, daftar/count satu query dengan staleTime 15 detik. Refetch ketika dibuka atau tab kembali aktif serta invalidasi dari booking/reschedule/cancel/read. Tidak ada interval polling. Placeholder halaman sebelumnya menjaga badge stabil saat pagination; query provider memisahkan cache lintas sesi/workspace. UI menunggu hasil server sebelum mengubah status; kegagalan tampil dengan retry/reload, tanpa sukses lokal palsu. Membuka link biasa menandai dibaca sebelum navigasi; modified click mengikuti perilaku browser tanpa mutasi otomatis.

Modal mempertahankan desain/icon yang ada, badge aktual, loading skeleton, error, empty state, mark-all, pagination, close/Escape/outside click, dan tanggal dalam timezone klinik. Tombol menunggu bootstrap scope siap supaya dialog tidak hilang saat QueryProvider menginisialisasi workspace.

## Seed dan lifecycle demo

Core seed memanggil seedPatientNotifications setelah resource tersedia. Seed berisi appointment confirmed dan record updated belum dibaca, serta receipt ready yang sudah dibaca, hanya jika resource sintetisnya ada. Upsert menjaga isi/readAt yang sudah ada. Tidak membuat tagihan/kunjungan baru hanya untuk notifikasi.

`DB_MAINTENANCE_ENABLED=true bun run db:seed:notifications` adalah seed terarah development untuk template, tanpa seed ulang seluruh aplikasi. Demo workspace baru/reset membuat contoh dari ID appointment/visit workspace sendiri sesudah clone dan workspace binding selesai. Workspace demo lama tidak otomatis ditulis ulang; contoh baru tersedia setelah reset atau login demo baru. Demo cleanup menghapus notifikasi sebelum resource/pasien dihapus.

Migration additive `20261201010000_notifications` dan generated Prisma client diperlukan. Migration dan seed template terarah sudah diterapkan di development, tanpa menampilkan credential/payload pasien.

## Pemeriksaan

`DB_MAINTENANCE_ENABLED=true bun run test:notifications` memakai dua workspace sementara: seed read/unread dan upsert, ownership/auth/Origin/strict input, read idempotent, pagination/clamp, mark-all snapshot, serta booking/create/reschedule/cancel retry tanpa duplikasi. Script membersihkan workspace/user sementara. Jalankan hanya pada target development yang lolos maintenance guard.

M26/M27 tetap belum dikerjakan dan M13 tetap ditunda. M28 tidak membutuhkan provider email/SMS.

Browser localhost:3000 pengguna lulus untuk list/count aktual, single-read → resource detail, mark-all/refresh, pagination, failure tanpa status sukses palsu lalu retry, empty/mobile dan tanpa page error. TypeScript, scoped lint dan diff check lulus; tidak menjalankan full build atau membuat/merestart server.

M31 menambahkan invalidasi Home setelah read single/all. Timestamp seed appointment notification untuk demo baru/reset dibatasi waktu pembuatan agar shift tanggal template tidak menghasilkan notifikasi di masa depan yang luput dari mark-all snapshot.
