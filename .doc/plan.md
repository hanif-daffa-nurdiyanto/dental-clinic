# Rencana implementasi Dental Patient Portal

Tanggal: 28 November 2026.

Tujuan: mengubah UI yang sudah selesai menjadi aplikasi patient portal dengan autentikasi, database, booking, rekam gigi, pengaturan, notifikasi, dan demo yang berfungsi.

## Baseline dan keputusan awal

- UI Next.js 16.4.6, React 19, Tailwind, serta modul domain sudah tersedia. Mayoritas data masih fixture dan mutasi masih preview lokal.
- `.env.local` sudah memuat `DATABASE_URL` (PostgreSQL), `PEXELS_API_KEY`, dan `MODE_DEMO`. Gunakan env yang tersedia; jangan menyalin nilainya ke dokumentasi, browser bundle, atau log.
- Default teknis rencana: PostgreSQL + Prisma untuk schema/migration, Better Auth untuk autentikasi/session, Zod untuk validasi, dan TanStack Query v5 untuk server state pada client. Verifikasi versi kompatibel sebelum instalasi; jangan sekaligus upgrade Next.js.
- Pertahankan struktur modular, route tipis, desain, Tailwind, animasi, sticky layout, dan accessibility yang sudah ada.
- Lingkup utama adalah portal pasien. Pengisian data klinis memakai seeder terlebih dahulu; dashboard admin/dokter tidak termasuk rencana ini.
- Pembayaran tetap di klinik sesuai desain. Aplikasi membaca biaya/payment record dan menghasilkan receipt yang sesuai data; tidak menambah payment gateway.
- Default timezone klinik `Asia/Manila` mengikuti alamat klinik pada desain, configurable pada data Clinic. Simpan timestamp UTC dan tampilkan sesuai timezone klinik.
- SMTP, Google OAuth, dan storage produksi belum terkonfirmasi tersedia. Milestone terkait menyediakan adapter/config dan menjelaskan batasan saat belum dikonfigurasi. Jangan menampilkan sukses palsu untuk integrasi yang belum aktif.

## Cara menjalankan milestone

Setiap milestone ditargetkan untuk **satu prompt Sol 6 medium**, dengan satu hasil yang dapat diperiksa. Ini batas lingkup kerja, bukan jaminan durasi/model. Jika ditemukan prasyarat belum selesai atau perubahan lintas banyak domain, pecah milestone sebelum menulis implementasi tambahan.

- Kerjakan sesuai urutan dependensi; satu prompt tidak otomatis mengerjakan milestone berikutnya.
- Maksimal satu alur utama per milestone. Hindari refactor lintas modul yang tidak diperlukan.
- Tandai `[x]` hanya setelah implementasi dan kriteria selesai terbukti. Semua checklist di bawah masih `[ ]` karena dokumen ini baru rencana.
- Setelah setiap milestone: catat perubahan, pemeriksaan, keterbatasan, dan langkah berikutnya di `.doc/implementation.md`; perbarui checklist di dokumen ini.
- Jalankan lint/typecheck terarah dan pemeriksaan perilaku yang relevan. Pengujian otomatis diprioritaskan pada otorisasi, token, transaksi, dan isolasi demo. Tidak menjalankan build penuh berulang pada setiap perubahan UI.
- Migration/seed harus memeriksa target database terlebih dahulu. Jangan menjalankan reset, drop, atau seeder destruktif secara otomatis pada database yang belum dikenali sebagai target pengembangan/demo.

Contoh prompt:

> Kerjakan milestone M12 saja dari .doc/plan.md. Ikuti AGENTS.md dan dependensinya. Pertahankan UI existing, lakukan pemeriksaan terarah, update implementation.md, lalu centang langkah yang benar-benar selesai. Jika lingkupnya membesar, laporkan pemecahan yang diperlukan tanpa mengerjakan milestone lain.

## Struktur implementasi

- `shared/server/`: env tervalidasi, Prisma client, session helpers, error mapping, dan adapter storage/email yang hanya berjalan di server.
- `shared/query/`: QueryClient provider, key factory, fetcher, dan kebijakan cache.
- `modules/<domain>/server/`: repository/service/authorization domain.
- `modules/<domain>/schemas/`, `queries/`, `hooks/`: kontrak input/output dan koneksi UI domain.
- `app/api/**/route.ts`: adapter HTTP tipis menuju service domain. Backend menetapkan identitas pengguna dari session, bukan body request.
- `prisma/`: schema, migration, serta seeder modular. Jangan mencampur seed fixtures dengan komponen UI.
- Server Components dapat memanggil service langsung untuk prefetch; client menggunakan endpoint melalui TanStack Query. Jangan membuat request HTTP ke aplikasi sendiri dari server bila service bisa dipanggil langsung.

## Kontrak data dan caching

Kelompok model yang dibutuhkan, ditambahkan bertahap melalui migration:

| Domain | Model utama |
| --- | --- |
| Identity | Model auth dari Better Auth, Clinic, Patient, DemoWorkspace bila demo aktif |
| Scheduling | Dentist, Service, AvailabilityRule, ScheduleException, Appointment, AppointmentEvent |
| Onboarding | OnboardingDraft, AgreementVersion, AgreementAcceptance, HealthProfile, EmergencyContact |
| Clinical | ToothRecord, ToothHistory, VisitSummary, Treatment, Prescription, MedicalFile, Payment, Receipt |
| Account | Notification, ReminderPreference, DataExportRequest, AccountClosureRequest, AuditEvent |

Kewajiban data: FK/index, patient ownership, clinic scope, status enum, timestamps, unique email/identitas sesuai auth, integer minor units untuk uang, serta riwayat perubahan booking. Tidak perlu membangun seluruh schema dalam satu milestone.

TanStack Query menjadi cache server state utama pada client; state input/draft UI tetap lokal atau memakai endpoint draft saat diperlukan.

| Query | Stale time awal | Invalidasi utama |
| --- | --- | --- |
| Service/dentist/clinic | 5 menit | perubahan catalog atau pergantian workspace |
| Patient/settings/health | 1 menit | save profil, health, onboarding |
| Appointments/list/detail | 30 detik | create, cancel, reschedule |
| Availability | 15 detik | pemilihan service/dentist/date serta mutasi booking |
| Dental record/visit | 1 menit | perubahan data klinis, upload/delete file |
| Notifications/unread | 15 detik | read, mark-all, event booking |
| Home summary | 30 detik | booking, health, visit/payment yang memengaruhi summary |

- Key selalu memasukkan identitas session/patient dan workspace demo jika ada; filter, tanggal, pagination, dan ID resource menjadi bagian key.
- QueryClient server dibuat per request; instance browser stabil selama sesi. Session/otorisasi tetap diverifikasi server pada setiap request.
- Saat logout/pergantian akun: cancel request berjalan, clear cache client, lalu refresh/navigasi. Jangan mempertahankan data pasien lewat localStorage/query persistence.
- API data privat tidak memakai cache publik. Cache Components Next.js hanya untuk data yang aman dibagi; jangan menaruh session atau rekam medis pada cache global.
- Prefetch/dehydrate/HydrationBoundary hanya untuk data yang memang dipakai layar. Hindari dua sumber kebenaran antara fixture, cache Next.js, dan TanStack Query.
- Mutasi booking tidak di-retry otomatis; gunakan idempotency key untuk pencegahan double-submit. Request GET boleh retry terbatas untuk gangguan jaringan, bukan 401/403/validasi.
- `params`, `searchParams`, dan session API mengikuti dokumentasi Next.js lokal serta Suspense/loading boundaries yang diperlukan.

## Kontrak mode demo dan seeder

- `MODE_DEMO` dibaca dan divalidasi di server. Client hanya menerima konfigurasi aman seperti `demoEnabled`, bukan rahasia env.
- Demo menggunakan database dan service yang sama dengan flow normal, dengan **data sintetis terisolasi per pengunjung/workspace**. Flag demo tidak boleh menjadi bypass otorisasi.
- Login demo dapat terisi dengan akun sintetis khusus pengunjung; register mendapat nama/email contoh yang unik, termasuk password demo yang jelas bukan kredensial pengguna nyata. Pada mode normal field akun baru/password kosong.
- Credential login demo hanya boleh dibuat/diberikan oleh endpoint demo ketika mode aktif; jangan menyertakan credential live. Password asli tidak dicatat, dipersist sebagai plaintext, atau dimasukkan ke query key.
- Setiap pengunjung dapat mencoba booking/cancel/edit tanpa mengubah showcase pengunjung lain. Template seed bersama bersifat read-only bagi pasien demo; reset hanya workspace milik sesi tersebut.
- Mode demo memakai email outbox/no-send, OAuth stub yang berlabel demo, dan storage contoh. Tidak mengirim email/SMS atau melakukan penutupan akun live.
- Demo punya indikator, tombol reset yang terkonfirmasi, batas request/resource, expiry, dan cleanup workspace. `MODE_DEMO=false` mematikan endpoint serta credential demo.
- Seeder idempotent berbasis stable key/upsert, memakai credential sintetis yang di-hash melalui mekanisme auth, transaksi yang sesuai, dan tanggal relatif terhadap tanggal seeding/timezone klinik.
- Seed mencakup state kosong dan berisi, appointment upcoming/past/cancelled, dentist/service/availability, 32 gigi yang konsisten, health check parsial/lengkap, agreement, visit/treatment, payment/receipt, notifikasi read/unread, serta preferensi reminder.
- Pexels opsional untuk avatar dokter atau foto suasana klinik. Panggilan hanya dari script/server, cache hasil melalui manifest asset, simpan ID foto/photographer/source URL, tampilkan attribution, dan sediakan fallback lokal jika API gagal. Jangan menyamarkan foto stok sebagai X-ray atau bukti klinis pasien.

## Milestone fondasi

### [x] M01 — Env dan akses database

Dependensi: tidak ada.

- [x] Validasi env existing; sediakan `.env.example` tanpa nilai rahasia. Definisikan flag demo dan konfigurasi dasar app/auth.
- [x] Pasang Prisma dan driver PostgreSQL yang kompatibel; buat server-only client dengan lifecycle yang sesuai development.
- [x] Buat pemeriksaan koneksi terbatas tanpa mencetak connection string; dokumentasikan target migration/seed yang aman.
- [x] Selesai bila koneksi DB berhasil dan env invalid menghasilkan pesan jelas tanpa membocorkan rahasia.

### [x] M02 — Schema identity dan autentikasi

Dependensi: M01.

- [x] Pasang Better Auth, model auth yang diperlukan, Clinic, Patient, dan migration pertama.
- [x] Konfigurasikan handler auth, cookie session, origin yang dipercaya, serta helper `requirePatient` server-side.
- [x] Definisikan pemisahan session auth vs profil pasien; status onboarding tersedia pada Patient.
- [x] Selesai bila service dapat mengenali session valid/invalid dan schema berhasil dimigrasikan pada target development.

### [x] M03 — TanStack Query dan kontrak API

Dependensi: M02.

- [x] Pasang Query v5, provider browser stabil, QueryClient server per request, dan query key factory berscope.
- [x] Buat fetcher typed, kontrak error/validasi, penanganan 401, serta kebijakan retry/stale time awal.
- [x] Buat query `/api/me` untuk membuktikan integrasi; gunakan Suspense/loading yang sesuai.
- [x] Selesai bila data `/me` tercache dalam sesi dan cache terhapus saat session diganti/logout.

### [x] M04 — Schema scheduling

Dependensi: M02.

- [x] Tambahkan Dentist, Service, aturan ketersediaan, pengecualian jadwal, Appointment, dan AppointmentEvent.
- [x] Definisikan durasi, buffer bila diperlukan, lifecycle appointment, idempotency key, serta constraint/index untuk penjadwalan.
- [x] Rancang pencegahan overlap interval per dokter di database, termasuk transaksi untuk layanan berdurasi berbeda.
- [x] Selesai bila migration valid dan model mendukung availability, cancel, serta reschedule tanpa duplikasi resource.

### [x] M05 — Schema onboarding dan kesehatan

Dependensi: M02.

- [x] Tambahkan draft onboarding, agreement berversi/acceptance, jawaban health check, dan emergency contact.
- [x] Simpan jawaban terstruktur per pertanyaan; hitung completion dari jawaban, bukan angka fixture.
- [x] Catat versi agreement, timestamp, dan nama tanda tangan tanpa menimpa acceptance lama.
- [x] Selesai bila schema mencakup 11 pertanyaan yang ada dan draft bisa dilanjutkan setelah login.

### [x] M06 — Seeder inti yang dapat diulang

Dependensi: M04–M05.

- [x] Buat `db:seed` dengan seed clinic, dokter, layanan, jadwal, pasien sintetis, onboarding, serta booking lintas status.
- [x] Gunakan auth API/hasher resmi untuk password seed; jangan menyimpan plaintext sebagai credential DB.
- [x] Stable key, tanggal relatif, dan guard target DB; seed ulang tidak menduplikasi data atau menghapus data live.
- [x] Selesai bila dua kali menjalankan seed menghasilkan dataset konsisten yang dapat dipakai milestone berikutnya.

### [x] M07 — Isolasi workspace demo

Dependensi: M03, M06.

- [x] Tambahkan model/scope demo dan service membuat workspace pengunjung dari template seed inti.
- [x] Bind workspace ke principal/session server; enforce scope pada repository dan helper authorization.
- [x] Definisikan reset milik sesi, expiry, dan cleanup; template bersama tidak bisa dimutasi pasien.
- [x] Selesai bila dua sesi demo memiliki data independen dan tidak dapat mengakses resource satu sama lain.

### [x] M08 — Prefill dan entry demo

Dependensi: M07.

- [x] Hubungkan `MODE_DEMO` ke UI auth/onboarding; isi login dan register memakai data sintetis yang sesuai workspace.
- [x] Tambahkan badge demo, instruksi singkat, serta reset workspace dengan konfirmasi.
- [x] Mode normal tidak memuat data/credential demo; endpoint demo menolak request saat flag mati.
- [x] Selesai bila calon klien bisa masuk dan mencoba form tanpa menyiapkan akun manual, dengan session normal tetap berlaku.

## Milestone auth dan onboarding

### [x] M09 — Login, logout, dan proteksi portal

Dependensi: M02–M03, M08.

- [x] Ganti submit login sementara dengan sign-in sesungguhnya dan error kredensial yang jelas.
- [x] Hubungkan Keep me logged in, logout sidebar/Settings, `/me`, dan identitas pada shell.
- [x] Lindungi route/API pasien; session/headers pada server memakai boundary yang sesuai instant navigation.
- [x] Selesai bila login invalid ditolak, login valid menuju tujuan yang benar, dan logout membersihkan cache serta memutus akses privat.

### [x] M10 — Create account dan draft onboarding

Dependensi: M05, M09.

- [x] Simpan akun/profil tahap pertama melalui auth library; validasi server dan tangani email duplikat.
- [x] Persist draft non-password dan tahap onboarding; tentukan resume ke agreement/health saat login ulang.
- [x] Normalisasi email/mobile, tanggal lahir, dan syarat password pada server maupun UI.
- [x] Selesai bila akun baru bisa melanjutkan tahap kedua setelah refresh tanpa menyimpan password draft.

### [x] M11 — Clinic agreement persisten

Dependensi: M10.

- [x] Ambil agreement aktif dari DB; simpan acceptance wajib, opt-in opsional, versi, signature, dan timestamp server.
- [x] Save and exit benar-benar menyimpan draft; Back/refresh tidak menghilangkan pilihan.
- [x] Jaga acceptance idempotent dan blok lanjut jika syarat wajib belum terpenuhi di server.
- [x] Selesai bila tahap berikutnya hanya dibuka setelah acceptance yang valid; tanggal tidak lagi hardcoded.

### [x] M12 — Health check dan penyelesaian onboarding

Dependensi: M11.

- [x] Persist 11 jawaban, detail kondisional, dan pilihan eksklusif; progress dihitung server/client dari kontrak sama.
- [x] Save and exit/resume bekerja, termasuk state jawaban belum terisi dan pertanyaan yang dilewati.
- [x] Finish menetapkan status onboarding sesuai aturan skip desain dan menuju Home; invalidasi query profil/health/Home.
- [x] Selesai bila jawaban baru terlihat pada Health profile pasien yang sama setelah refresh.

### [x] M13 — Forgot/reset password dan email adapter

Status: sebelumnya ditunda pada 2026-11-30; diimplementasikan 2026-12-01 memakai Resend sesuai permintaan pengguna. Domain sender verified dan env dikonfigurasi. Uji inbox riil ditunda oleh pengguna; belum mengklaim delivery berhasil.

Dependensi: M09.

- [x] Adapter Resend dengan env server dan outbox privat/demo; token dibuat/diperiksa auth library.
- [x] Forgot password, Check your email, dan set password baru terhubung dengan token sekali pakai/expiry.
- [x] Respons generik, throttle resend dan status provider tidak mengklaim inbox delivery.
- [x] Reset outbox end-to-end, expiry/reuse denial, revoke sesi dan setup password akun tanpa credential lulus. Pengiriman riil masih perlu uji inbox pengguna. Detail `.doc/password-reset.md`.

## Milestone booking

### [x] M14 — Catalog dan availability API

Dependensi: M04, M09.

- [x] Query layanan, dokter, dan slot berdasarkan service/date/dentist/timezone klinik dari DB.
- [x] Hitung slot dari jam kerja, pengecualian, durasi, serta appointment aktif; Any available dentist punya arti yang konsisten.
- [x] Hubungkan tahap Select booking dengan TanStack Query; hapus jadwal fixture untuk flow aktif.
- [x] Selesai bila perubahan layanan/dokter/tanggal memperbarui slot dan mengosongkan pilihan waktu yang tidak lagi valid.

### [x] M15 — Create booking transaksional

Dependensi: M14.

- [x] Server menghitung harga/durasi dan memvalidasi slot; pasien/dokter tidak dipercaya dari input tanpa otorisasi.
- [x] Confirm membuat satu appointment/event secara atomik dengan idempotency; alokasi Any available dentist aman dari race.
- [x] Confirmation memakai ID/ref hasil DB; invalidasi availability, appointments, dan Home.
- [x] Selesai bila double-submit tidak membuat duplikat dan dua pasien yang berebut slot tidak sama-sama mendapat interval sama.

### [x] M16 — List dan detail appointment

Dependensi: M15.

- [x] Ganti fixture list/detail dengan query DB berscope pasien, filter status, urutan tanggal, dan pagination.
- [x] Handle ID tidak ditemukan vs bukan milik pasien, empty/loading/error; pertahankan Suspense/loading instant navigation.
- [x] Export history CSV dan calendar memakai data aktual yang terotorisasi.
- [x] Selesai bila booking baru muncul pada list/detail, pasien lain tidak dapat membukanya, dan filter/status sesuai DB.

### [x] M17 — Cancel appointment

Dependensi: M16.

- [x] Simpan alasan, timestamp, lifecycle event, dan policy cutoff berdasarkan timezone klinik.
- [x] Cegah cancel kunjungan completed/cancelled atau melewati policy; retry tidak menggandakan event.
- [x] Invalidasi slot/list/detail/Home setelah sukses; tampilkan error server tanpa mengubah status palsu di UI.
- [x] Selesai bila pembatalan bertahan setelah refresh dan slot kembali tersedia sesuai policy.

### [x] M18 — Reschedule appointment

Dependensi: M17.

- [x] Pakai komponen booking reusable dan availability DB dengan exclusion appointment asal yang benar.
- [x] Mutasi jadwal lama/baru dan event dalam transaksi; bila slot baru gagal, booking lama tetap utuh.
- [x] Validasi cutoff, status, perubahan layanan bila diperbolehkan, durasi, dan konflik interval.
- [x] Selesai bila jadwal baru tersimpan konsisten pada list/detail/Home dan race slot ditangani dengan pesan yang dapat ditindaklanjuti.

## Milestone kesehatan dan klinis

### [x] M19 — Health profile dan emergency contact

Dependensi: M12.

- [x] Hubungkan overview, highlight, completion, dan Edit ke data onboarding pasien melalui query/mutation.
- [x] Gunakan kontrak pertanyaan yang sama dengan Health check; hindari duplikasi state dan angka 7/11 permanen.
- [x] Simpan emergency contact, audit perubahan profil kesehatan, dan invalidasi query terkait.
- [x] Selesai bila edit bertahan setelah refresh dan tidak mengubah health profile pasien lain.

### [x] M20 — Schema dan seeder klinis

Dependensi: M06, M16.

- [x] Tambahkan tooth record/history, visit summary, treatment, prescription, medical file metadata, payment, dan receipt.
- [x] Seed relasi lengkap dengan booking completed, nomor gigi, tiga filling, status watch/missing, serta biaya yang totalnya konsisten.
- [x] Simpan versi/sumber consent dan audit pointer yang dibutuhkan; pasien tidak memiliki endpoint untuk mengubah catatan dokter.
- [x] Selesai bila seed klinis idempotent, relasi valid, dan tidak ada file/prescription palsu yang diklaim berasal dari pasien nyata.

### [x] M21 — Dental record dan tooth chart

Dependensi: M20.

- [x] Hubungkan 32 gigi, legend, selected tooth/history, treatment list, pagination, dan tab file/resep ke DB.
- [x] Ganti angka fixture dengan aggregate aktual dan empty state untuk konten yang belum ada.
- [x] Terapkan ownership pada semua endpoint/read download metadata.
- [x] Selesai bila chart, jumlah status, riwayat, dan treatment berasal dari dataset pasien yang sama.

### [x] M22 — Visit summary dan rincian pembayaran

Dependensi: M21.

- [x] Ganti route summary fixture menjadi detail berdasarkan visit ID dengan loading boundary yang sesuai Next.js.
- [x] Hubungkan tindakan, catatan, aftercare, before/after metadata, next appointment, dan payment/receipt dari DB.
- [x] Perlakukan receipt sebagai data pembayaran yang sah; jangan otomatis menandai semua visit Paid.
- [x] Selesai bila beberapa kunjungan berbeda bisa dibuka dan total pembayaran konsisten dengan item biaya.

### [x] M23 — Storage file privat dan foto akun

Dependensi: M22.

- [x] Buat adapter storage: filesystem privat untuk development dan S3-compatible untuk deployment melalui env tambahan.
- [x] Implementasikan upload avatar dengan validasi ukuran/tipe nyata, nama acak, dan penggantian file lama yang terkendali.
- [x] Download medical file memeriksa session/ownership dan memakai akses privat/signed URL berumur pendek; jangan taruh file pasien di `public/`.
- [x] Selesai bila foto tersimpan dan file pasien tidak bisa diunduh lewat URL publik atau ID milik pasien lain. Deployment menunggu storage yang sesuai platform.

### [x] M24 — PDF, receipt, dan agreement download

Dependensi: M11, M22–M23.

- [x] Buat generator PDF server reusable untuk record, visit summary, receipt, dan agreement berversi sesuai kepemilikan.
- [x] Isi dokumen dari DB, termasuk identitas, waktu, item, total, serta dokumen agreement yang diterima; tidak sekadar mencetak seluruh app.
- [x] Pastikan response attachment, tanggal/format uang, dan audit download sesuai kontrak. Demo diberi label sintetis.
- [x] Selesai bila dokumen dapat diunduh dan isinya cocok dengan data layar tanpa menampilkan data pasien lain.

## Milestone akun, komunikasi, dan Home

### [x] M25 — Personal details dan reminder preferences

Dependensi: M19, M23.

- [x] Hubungkan form Settings dan lima toggle reminder ke DB; dirty/saved state mengikuti hasil server.
- [x] Nama/avatar pada header, email/mobile reminder, dan profil menggunakan sumber pasien yang sama.
- [x] Perubahan email melalui flow verifikasi auth, bukan langsung menimpa identitas login; tanggal/sex/alamat tervalidasi.
- [x] Selesai bila perubahan terlihat setelah refresh pada semua layar terkait dan cache tervalidasi ulang.

Catatan implementasi: verifikasi email native aktif pada demo bersesi privat tanpa pengiriman; perubahan email mode normal dinonaktifkan eksplisit sampai transport email/M13 tersedia. Preferensi belum mengirim pesan (M29). Detail: `.doc/account-settings.md`.

### [ ] M26 — Password dan two-step sign-in

Dependensi: M13, M25.

- [ ] Hubungkan Change password melalui auth library dengan verifikasi yang dibutuhkan dan penanganan sesi lain.
- [ ] Implementasikan two-step sesuai UI: kode lewat SMS hanya bila provider SMS dikonfigurasi; adapter demo/outbox tidak dianggap keamanan live.
- [ ] Sediakan layar setup/verify/recovery yang diperlukan tanpa membuat sistem token sendiri.
- [ ] Selesai bila mode live tidak bisa menampilkan two-step Enabled sebelum challenge terverifikasi. Provider SMS adalah prasyarat aktivasi live.

### [x] M27 — Google sign-in

Dependensi: M09, M25.

- [x] Hubungkan Google OAuth pada login dan Settings lewat auth library, env client ID/secret, callback, serta aturan account linking yang aman.
- [x] Tangani email bentrok, akun belum onboarding, disconnect jika masih ada metode login lain, dan error callback.
- [x] Demo menyediakan aksi berlabel simulasi tanpa account linking live; mode normal tidak mengklaim connected jika provider belum siap.
- [x] Selesai bila OAuth dapat diuji dengan credential provider yang valid; tanpa credential, integrasi tetap nonaktif dan dijelaskan.

Catatan: user mengonfirmasi OAuth Google asli berhasil menuju Create account setelah restart server. Linking eksplisit/same-email, disconnect menjaga password login, demo simulasi. Akun Google-only belum mendukung export berbasis password; UI menonaktifkan dengan alasan. Detail `.doc/google-sign-in.md`.

### [x] M28 — In-app notifications

Dependensi: M15–M19, M22.

- [x] Tambahkan Notification dan seed read/unread; event booking dan perubahan relevan menghasilkan notifikasi secara idempotent.
- [x] Hubungkan modal, unread count, mark single/all, pagination, dan navigasi resource ke query/mutation.
- [x] Status baca persisten; notifikasi pasien lain tidak dapat diakses. Polling terbatas hanya jika diperlukan saat tab aktif.
- [x] Selesai bila notifikasi aktual muncul dan status baca tetap benar setelah pindah halaman/refresh.

Catatan: notifikasi in-app memakai DB dan event appointment, tanpa pengiriman email/SMS; detail `.doc/notifications.md`. M26–M27 tetap belum dikerjakan.

### [ ] M29 — Pengiriman reminder dan job terjadwal

Dependensi: M13, M25, M28.

- [ ] Buat outbox/job idempotent untuk email sehari sebelum, SMS dua jam sebelum, serta reminder lain sesuai preferensi.
- [ ] Worker/cron memeriksa perubahan jadwal dan pembatalan sebelum mengirim; gunakan timezone klinik serta penanda delivery/retry.
- [ ] Endpoint cron terlindungi; demo selalu no-send. Newsletter/offers tidak terkirim tanpa konten/campaign dan opt-in yang sesuai.
- [ ] Selesai bila job bisa dijalankan deterministik melalui outbox tanpa kirim ganda; live memerlukan scheduler dan provider email/SMS yang dikonfigurasi.

### [x] M30 — Privacy, export data, dan penutupan akun

Dependensi: M24, M26, M28.

- [x] View clinic agreement mengambil acceptance/version aktual; Request my data membuat request/export privat milik pasien.
- [x] Close account meminta reauthentication/konfirmasi dan mengikuti kebijakan retensi klinik; revoke sesi tanpa menghapus catatan medis secara sembarang.
- [x] Tambahkan audit mutasi sensitif; tetapkan masa berlaku export, akses pemilik, dan status request.
- [x] Selesai bila request/status bertahan setelah refresh. Aktivasi live penutupan akun menunggu kebijakan retensi yang disetujui pemilik klinik; demo hanya mengubah workspace sintetis.

Catatan: export JSON privat berlaku 24 jam; closure hanya aktif untuk workspace demo dengan reauthentication, semua sesi dicabut, record tidak dihapus oleh aksi ini. Closure live dinonaktifkan sampai kebijakan retensi disetujui; M26 tetap ditunda. M13 kini menyediakan reset/setup password via inbox. Detail `.doc/privacy.md`.

### [x] M31 — Home memakai aggregate aktual

Dependensi: M18–M19, M22, M25, M28.

- [x] Ganti greeting, next visit, tooth stats, checklist persiapan, treatment plan, dan recent visits dengan aggregate pasien.
- [x] Gunakan data sumber yang sama dengan halaman detail; tidak ada tanggal, status agreement, atau jumlah gigi yang bertentangan.
- [x] Sediakan first-time/empty/cancelled states; quick actions menuju resource aktual.
- [x] Selesai bila booking/edit health/mark notification tercermin di Home lewat invalidasi tanpa refresh manual.

Catatan: Home membaca aggregate DB scoped dan treatment-plan items aktual; synthetic template plan tersedia untuk demo baru/reset, tanpa membuat rencana klinis otomatis. Detail `.doc/home.md`.

### [x] M32 — Asset seeder Pexels dan kelengkapan demo

Dependensi: M23, M31.

- [x] Buat script opsional `db:seed:assets` yang memakai `PEXELS_API_KEY`, membatasi pencarian, dan memakai manifest hasil/cache agar tidak meminta gambar yang sama berulang.
- [x] Seed avatar dokter/foto klinik beserta attribution/sumber; fallback lokal saat key/API tidak tersedia. Medical files memakai contoh sintetis berlabel, bukan foto stok sebagai bukti klinis.
- [x] Lengkapi template workspace demo dengan visit, file contoh, receipt, serta skenario kosong/parsial agar semua fitur mudah dipresentasikan.
- [x] Selesai bila seed ulang tidak mengunduh ulang asset tanpa alasan dan demo tetap bisa berjalan saat Pexels tidak tersedia.

Catatan: seeder Pexels opsional dengan manifest/cache/fallback; file demo adalah PNG sintetis melalui route privat, bukan foto stok klinis. Reset demo login mendukung complete/empty/partial. Detail `.doc/demo-assets.md`.

## Milestone penyelesaian

### [ ] M33 — Audit batas cache dan akses pasien

Dependensi: M31–M32.

- [ ] Periksa setiap endpoint/query terhadap patient/workspace ownership, invalidasi mutasi, logout/cache clear, serta query loading/error.
- [ ] Tambahkan pemeriksaan terarah untuk akses silang dua akun, dua workspace demo, double booking, idempotency, token reset, dan mutasi tanpa session.
- [ ] Pastikan tidak ada field berisi pasien fixture pada mode normal, secret env di browser/log, atau fallback sukses palsu.
- [ ] Selesai bila seluruh pemeriksaan kritis di atas lulus dan tidak ada error instant navigation pada alur utama.

### [ ] M34 — Runbook dan readiness deployment

Dependensi: M33; integrasi live bergantung credential/provider terkait.

- [ ] Dokumentasikan instalasi, env tambahan, migration, seed inti/klinis/assets, demo entry/reset/cleanup, storage, email/SMS, dan scheduler.
- [ ] Catat matriks fitur live vs demo vs integrasi belum dikonfigurasi; jalankan lint/typecheck serta satu build produksi saat konfigurasi sudah siap.
- [ ] Lakukan smoke flow: register → agreement → health → Home → booking → reschedule/cancel → record/download → settings → logout/login.
- [ ] Selesai bila langkah setup dapat diulang dan fitur yang belum mempunyai provider dinyatakan jelas; deployment tidak dilakukan otomatis sebagai bagian penulisan rencana.

## Batas lingkup dan prasyarat eksternal

- CRUD admin/dokter, integrasi EMR klinik, pembayaran online, serta pengiriman campaign newsletter tidak tersirat dari portal pasien dan tidak otomatis ditambahkan.
- Provider SMTP/SMS, credential Google, storage produksi, URL deployment, serta kebijakan retensi dibutuhkan pada milestone terkait. Tidak diperlukan untuk mulai M01–M12 dan alur demo/outbox.
- Tidak perlu pertanyaan tambahan untuk menyusun rencana ini. Asumsi teknis di atas dapat diubah sebelum milestone terkait dikerjakan; bila credential atau kebijakan live belum tersedia, tandai integrasinya belum selesai alih-alih mensimulasikan sukses produksi.

## Referensi implementasi

- [TanStack Query: Advanced Server Rendering](https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr) — provider, prefetch, hydration, dan isolasi client server/browser.
- [Better Auth: Next.js integration](https://better-auth.com/docs/integrations/next) — handler, client, serta pembacaan session pada Next.js.
- [Pexels API documentation](https://www.pexels.com/api/documentation/) — API server-side, sumber asset, attribution, dan penggunaan cache untuk menghemat request.
- Dokumentasi Next.js yang terpasang di `node_modules/next/dist/docs/` tetap menjadi acuan API/convention proyek ini.
