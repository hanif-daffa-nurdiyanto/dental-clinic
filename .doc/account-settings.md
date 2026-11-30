# Personal details dan reminder preferences (M25)

## Sumber data dan penyimpanan

GET/PATCH `/api/account/settings` memakai pasien/klinik/workspace dari sesi, bukan ID kiriman. Response private/no-store. PATCH memeriksa Origin dan strict schema; hanya nama, tanggal lahir, mobile, sex/alamat atau lima flag reminder yang diterima. Email tidak dapat disisipkan ke perubahan profil. Validasi nama/tanggal/mobile memakai kontrak onboarding; sex nullable mempunyai tiga nilai, alamat nullable maksimum 500 karakter.

Patient menyimpan profileVersion dan reminderVersion terpisah, sehingga toggle reminder tidak membatalkan draft personal details. Mutasi memakai UUID requestKey, hash payload, CAS version, owner advisory lock dan patient row lock. Retry identik mengembalikan state tersimpan tanpa menulis audit/version dua kali; key dengan payload lain atau stale version menghasilkan 409. SettingsChange mencatat actor, jenis, versi dan nama field yang berubah tanpa salinan isi personal. Nama Patient dan User.name berubah dalam transaksi yang sama.

Form mempertahankan draft dan menunggu acknowledgement server. Toggle menampilkan state terkonfirmasi. Hasil jaringan tidak pasti mengunci input terkait, menawarkan retry request yang sama atau reload saved settings; tidak memberi sukses palsu. TanStack query berscope sesi/workspace/pasien, stale 60 detik, loading skeleton dan invalidasi setelah save. Reload saat error mengganti draft dengan hasil server.

`/api/me` menjadi sumber nama/email/mobile/avatar untuk header dan konteks halaman. PortalSessionProvider mengambil identitas live dari shell hanya bila user/session/workspace cocok dengan identitas route yang terotorisasi; pemeriksaan sesi tetap berjalan. Ini mencegah identitas server dari prefetch menimpa nama baru setelah save. Home greeting memakai firstName aktual; aggregate Home lainnya tetap M31.

## Preferensi

Lima flag: email sehari sebelum, SMS dua jam sebelum, dental record update, check-up due, clinic news/offers. Default normal false; onboarding selesai mengisi email/SMS dari persetujuan reminder. Migration mempertahankan pilihan email/SMS yang telah diberikan melalui acceptance aktif; tidak otomatis mengaktifkan newsletter. Acceptance historis tidak diubah saat toggle diedit.

Booking catalog membawa default email/SMS pasien dan Review menampilkan kontak dari identitas aktual. Default diterapkan ketika draft booking baru dibuat. Draft yang sedang dikerjakan dan snapshot appointment terdahulu tidak ditimpa oleh perubahan global. Pengiriman email/SMS mengikuti M29; menyimpan preferensi tidak mengirim pesan.

## Perubahan email dan batas integrasi

Menggunakan changeEmail/verify-email Better Auth, bukan update User.email melalui API profil atau token buatan sendiri. Email lama tetap dipakai sampai verifikasi selesai. Akun dengan email lama terverifikasi memerlukan persetujuan alamat lama lalu verifikasi alamat baru; akun yang sebelumnya belum terverifikasi hanya melewati verifikasi alamat baru. Native flow mempertahankan emailVerified sebelumnya.

Belum ada transport/provider email; M13 masih ditunda. Mode normal menonaktifkan perubahan email dengan pesan eksplisit. Hook auth menolak permintaan delivery tanpa konfigurasi, tidak menyatakan email sudah dikirim. Integrasi provider live perlu mengganti adapter pengiriman dan guard verifikasi demo ketika M13 dikerjakan; fitur ini belum siap mengirim email produksi.

Mode demo hanya menerima alamat sintetis `.invalid`, tanpa pengiriman. Callback native Better Auth disimpan pada DemoEmailMessage selama 15 menit dan ditampilkan sebagai Open demo verification. GET outbox dan penggunaan link membutuhkan user, session, patient, clinic, workspace aktif dan accountEmail yang sesuai. Link tidak diterima dari sesi lain/anonim, setelah email berubah, workspace reset, atau kadaluarsa. Token/native URL tidak boleh masuk log. Endpoint hanya mengizinkan callback yang dibuat auth pada origin/path verify-email internal. Demo cleanup menghapus pesan dan audit Settings bersama graph workspace.

## Validasi terarah

`DB_MAINTENANCE_ENABLED=true bun run test:settings` hanya untuk target development yang disetujui guard. Memakai dua workspace sintetis dan membersihkan seluruh datanya: persistensi profil/identitas/lima flag, versi terpisah, concurrent identical retry/audit tunggal, stale/key conflict, invalid input/identity injection, auth/Origin/isolation, dua tahap native email dan penolakan sesi asing/replay.

Browser pada server pengguna localhost:3000 memeriksa save/refresh, lima toggle, default catalog, header dan Home greeting setelah navigasi client tanpa reload, native email dua tahap, kontak aktual, mobile tanpa overflow dan tanpa page error. TypeScript dan scoped lint lulus. Tidak menjalankan full build atau membuat/merestart dev server.
