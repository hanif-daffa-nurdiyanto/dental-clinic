# Home aggregate pasien (M31)

## Sumber dan scope

GET `/api/home` memakai requirePortalPatient, strict empty query, private/no-store dan whitelist DTO. Patient/clinic/workspace dari sesi. Seluruh aggregate dibaca sequential dalam RepeatableRead, dengan asOf/timezone yang sama. Tidak memuat storage key, credential atau isi health answer; progress health saja yang dikirim.

- Greeting memakai firstName Patient dan jam/tanggal klinik, bukan nama/tanggal fixture.
- Next visit adalah CONFIRMED dengan startsAt >= asOf, urutan startsAt/id ascending seperti daftar appointments. Detail/reschedule menggunakan ID aktual; reschedule hanya tersedia sebelum deadline klinik. Cancellation tidak diperlakukan sebagai upcoming atau completed.
- Chart counts berasal dari ToothRecord yang sama dengan Dental record: 32 posisi, field yang belum ada tetap unrecorded dan tidak dianggap healthy. Missing/cavity/crown tetap terlihat. Waktu chart diperbarui terpisah dari waktu visit terakhir. Last cleaning hanya appointment COMPLETED dari service slug cleaning dengan completedAt tercatat, tanpa menebak dari judul treatment.
- Latest note/recent visits berasal dari VisitSummary, menggunakan author snapshot dan ID visit aktual. Home menampilkan maksimal tiga visit dengan urutan occurredAt/id seperti Dental record; tidak menyamakan NO_SHOW atau jadwal lewat dengan visit selesai.
- Health checklist memakai submittedAt dan progress answered/skipped dari helper onboarding yang sama. Skipped tetap dinyatakan; on-file tidak dianggap bukti semua jawaban terisi. Agreement on-file adalah acceptance yang tidak withdrawn, beserta versi/tanggal aslinya; tidak mengklaim versi lama sebagai persetujuan versi aktif terbaru.
- Unread count berasal dari Notification scoped. Klinik hanya memakai nama/timezone DB. Alamat, map dan jam buka fixture dihapus karena belum ada data lokasi/jam layanan yang disimpan.

## Treatment plan

Sebelumnya belum ada penyimpanan treatment plan. TreatmentPlanItem menambah item per pasien, posisi unik, judul, synthetic flag serta appointment optional dengan composite FK appointment/patient/clinic. Tidak membuat rencana klinis otomatis dari hasil chart/treatment history. Tidak menambah CRUD klinisi/admin.

Status diturunkan dari appointment yang ditautkan: COMPLETED → done, CONFIRMED future → booked, CANCELLED → cancelled, NO_SHOW → missed, CONFIRMED lewat → awaiting clinic update; tanpa appointment → planned/not booked. Done count memakai status COMPLETED, bukan tanggal yang telah lewat. Reschedule mempertahankan hubungan dan mengambil tanggal baru. Cancel tidak membuat step selesai. Appointment baru tidak otomatis ditautkan berdasarkan kecocokan nama layanan; itu keputusan penulis rencana klinis.

Home menampilkan delapan item pertama dengan total/completed seluruh item dan pesan batas bila ada lebih banyak. Done items menuju visit summary jika tersedia, selain itu appointment detail; planned item menuju booking. Rencana kosong dinyatakan eksplisit.

Core seed dan `DB_MAINTENANCE_ENABLED=true bun run db:seed:treatment-plan` menambah empat item sintetis pada template saja, preserving existing items. Demo baru/reset mengkloning item dengan appointment ID milik workspace sendiri, menolak plan non-synthetic. Cleanup menghapus plan sebelum appointment, dan privacy export M30 menyertakan plan. Workspace lama tidak ditulis ulang; reset/login demo baru menyediakan contoh baru. Migration additive `20261201030000_home_treatment_plan`, generation dan seed template terarah diterapkan guarded di development.

Timestamp contoh appointment notification kini dibatasi ke waktu saat seed, karena shift tanggal template dapat menghasilkan jam notifikasi di masa depan. Ini mencegah notifikasi contoh baru/reset luput dari mark-all snapshot. Read state workspace lama tidak ditimpa.

## Cache dan UI

TanStack key scope session/workspace/self/home, staleTime 30 detik, AbortSignal, skeleton dan error/retry. Persistent portal shell tetap digunakan; API tidak bergantung usePathname atau blocking URL data. Booking/reschedule/cancel/Settings/health mutations memakai invalidasi yang sudah ada; notification read juga menginvalidasi Home. Tidak ada interval polling. Saat background refresh gagal, error ditampilkan bersama data terakhir.

Hero/summary/plan/checklist/history/quick actions memakai DTO yang sama. Tidak ada fixture home-data; file tersebut hanya menyimpan formatter. Tidak mengklaim seluruh persiapan selesai atau tidak ada tugas lain berdasarkan data parsial. Empty/first visit/no-next/cancelled/chart-unrecorded/plan-empty/health-null/withdrawn acceptance mempunyai state yang jelas. Synthetic content berlabel.

## Validasi

`DB_MAINTENANCE_ENABLED=true bun run test:home` memakai dua workspace sementara: source consistency dengan record/appointments, plan FK/progress/date reschedule/cancel, booking menjadi next, unread readback, identity/partial-chart isolation serta empty/withdrawn states/auth/query guards. Semua workspace/user uji dibersihkan.

Browser localhost:3000 pengguna lulus untuk actual detail/reschedule/visit links, plan/progress, notification/health invalidation tanpa reload, booking UI → cached Home next visit aktual, mobile tanpa overflow dan tanpa page error. TypeScript, scoped lint dan diff check lulus. Tidak menjalankan full build, core seed ulang atau membuat/merestart dev server.
