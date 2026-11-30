# Clinic agreement persisten (M11)

## Data dan scope

`GET /api/onboarding/agreement` memuat dokumen published/active milik klinik pasien, paragraf konten/hash/version, nama/timezone klinik, tanggal lokal server, form draft, versi draft, serta acceptance aktif bila tersedia. User/patient/clinic diturunkan dari session dan guard M07, bukan input client. Response private/no-store dan tidak memberi token atau data pasien lain.

Dokumen berubah berarti pilihan draft versi lama tidak digunakan untuk versi baru. Signature awal memakai nama pasien; checkbox wajib maupun opt-in tidak dicentang otomatis. Bila acceptance sudah tersimpan, field ditampilkan dari record signed dan read-only; tanggal berasal dari acceptedAt server dalam timezone klinik. Tanggal sebelum signing berasal dari tanggal klinik pada GET, menggantikan fixture 2 October 2026.

## Draft dan acceptance

`POST /api/onboarding/agreement` membutuhkan Origin tepercaya, document ID, expectedVersion, action `draft`/`accept`, dua consent wajib, reminder opt-in dan signature. Input strict menolak scope tambahan. Draft boleh belum lengkap; accept membutuhkan kedua consent true dan signature trim 3–200 karakter.

Semua write memakai lock per user yang sama dengan account setup, expected version draft, pemeriksaan dokumen aktif dan row share lock dokumen selama transaksi. Draft basi atau versi dokumen berubah menghasilkan 409. Draft hanya mengubah agreementData/stage/version, tidak menimpa accountData atau healthData.

Acceptance, perubahan status patient ke AGREEMENT_ACCEPTED, serta draft stage HEALTH tersimpan atomik. Timestamp dibuat server. Reminder false tetap false. Pengiriman bersamaan/retry dengan isi signature/opt-in sama mengembalikan record yang sama tanpa acceptance tambahan, meski expectedVersion awal sudah terlewati. Replay dengan signature/opt-in berbeda ditolak; record signed tidak di-update. Constraint/trigger M05 tetap menjaga signature/history DB.

## UI dan Save and exit

Konten penuh menggunakan DTO DB; TanStack query key meliputi user/session/workspace. Editor menyimpan perubahan otomatis setelah 450 ms, menserialkan request agar versi tidak saling balapan, dan menampilkan Saving/Saved/Not saved. Save and exit dan tombol Back menunggu draft tersimpan sebelum berpindah halaman; Save and exit menuju login tanpa mencabut session. Login existing melanjutkan ke agreement atau health sesuai status DB.

Refresh sebelum perubahan terkonfirmasi atau saat request masih berjalan memicu native beforeunload warning. Tunggu status Saved untuk memastikan perubahan sudah dikonfirmasi server. Konflik/network failure menghentikan write berikutnya dan meminta reload, karena hasil/versi request gagal bisa belum pasti; editor tidak menimpa draft baru secara diam-diam. Signing mengunci record dan menginvalidasi query session/draft/profile terkait sebelum navigasi health.

## Proteksi langkah berikutnya

Page agreement dan health memakai guard server di bawah Suspense. Anonim ke login, profil belum tersedia ke create-account, akses nonaktif ke access-unavailable, onboarding completed ke Home. Health juga memakai `requireAcceptedAgreement`: membutuhkan acceptance belum withdrawn untuk dokumen aktif dan status patient yang sesuai. Mengubah draft stage/URL tidak membuka health check; withdrawal menutup gate meski status masih AGREEMENT_ACCEPTED.

Helper ini tersedia untuk API health/finalisasi M12. M11 tidak mengimplementasikan persistence health answers, finish onboarding, atau withdrawal/settings flow M30. Save and exit di health masih preview sampai M12; keterangan UI membedakannya.

## Validasi

```sh
DB_MAINTENANCE_ENABLED=true bun run test:agreement
```

Check mencakup auth/scope/Origin, dokumen DB, draft parsial dan resume setelah logout/login, consent belum lengkap, stale version, document klinik lain, concurrent acceptance idempotent, optional opt-out, timestamp server, status/stage, signature berbeda dan gate setelah withdrawal. Data uji sintetis dibersihkan.

Browser memeriksa gate health sebelum signing, konten/date, autosave/refresh, Save and exit/resume, Back, acceptance ke health serta tampilan signed read-only. Tidak ada page error. Scoped TypeScript/lint lulus. Tidak ada migration baru atau full build.
