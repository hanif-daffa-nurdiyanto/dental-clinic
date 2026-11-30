# Catalog dan availability (M14)

M13 dilewati sementara atas permintaan pengguna. M14 tidak bergantung pada email/reset password.

## Endpoint dan scope

- `GET /api/booking/catalog`: clinic/timezone, tanggal lokal hari ini, batas booking, service aktif beserta harga/durasi, dan dokter aktif beserta eligibility layanan.
- `GET /api/booking/availability?serviceId=...&date=YYYY-MM-DD&dentistId=...`: dokter opsional; tidak diisi berarti Any available dentist. Response mencakup wall-clock time klinik, startsAt/endsAt UTC dan daftar dokter yang tersedia pada slot tersebut.

Keduanya membutuhkan `requirePortalPatient`, berscope clinic/workspace dari session, dan private/no-store. Input strict menolak clinic/patient/timezone atau exclusion appointment kiriman client. Layanan/dokter nonaktif, klinik lain atau dokter yang tidak eligible ditolak. Tidak ada ID pasien/note appointment lain dalam response.

Rentang awal adalah hari ini sampai 120 hari berikutnya pada timezone klinik. Tanggal lampau/di luar rentang memberi slot kosong; tanggal tidak valid ditolak. Service/dentist berasal dari DB, bukan ID fixture UI.

## Perhitungan slot

Engine murni `availability-engine.ts` menggabungkan aturan kerja aktif pada weekday lokal dengan exception AVAILABLE dokter (grid default 30 menit). Interval kerja adjacent/overlap digabung untuk coverage, sehingga durasi dapat melintasi batas aturan yang tetap kontinu; jeda makan siang tidak dijembatani tanpa availability tambahan.

Kandidat mengikuti slotIntervalMinutes masing-masing rule. Durasi dan buffer service harus seluruhnya berada dalam coverage kerja. BLOCKED klinik/dokter selalu mengalahkan AVAILABLE. Appointment berstatus selain CANCELLED memblokir menggunakan blockedStartsAt/blockedEndsAt, sesuai constraint scheduling M04. Overlap memakai interval setengah terbuka, sehingga batas yang tepat bersebelahan diperbolehkan.

Slot yang sudah lewat/tepat now tidak ditawarkan. Any adalah union waktu yang memiliki minimal satu dokter aktif/eligible; dentistIds diurutkan stabil dan tidak mengalokasikan dokter dulu. Memilih dokter tertentu membatasi perhitungan pada dokter tersebut. Tidak ada write/booking reservation pada GET.

Timezone dikonversi memakai Intl, bukan timezone komputer. Waktu lokal DST yang tidak ada ditolak; label wall-clock ambigu ditawarkan sekali dengan occurrence UTC valid paling awal. Exception tambahan memakai interval UTC aktual dan dibatasi ke hari klinik yang diminta. M15 harus memakai startsAt UTC hasil availability dan memvalidasi ulang di server sebelum membuat appointment.

## Select booking

Flow `/book-appointment` memuat katalog melalui TanStack Query (stale 5 menit), lalu availability per user/session/workspace/clinic/service/date/dentist (15 detik), dengan AbortSignal dan tanpa placeholder slot dari filter lain. Tidak ada waktu terpilih otomatis. Cleaning dipilih awal bila ada dalam katalog, selain itu service pertama yang tersedia.

Pergantian service/date/dentist membersihkan waktu. Service berubah juga mengembalikan dokter ke Any agar tidak memakai eligibility lama. Respons availability menghapus waktu yang tak lagi valid; saat fetching/error, waktu tidak dapat diteruskan ke Review. Loading/empty/error ditampilkan eksplisit. Calendar Today/rentang memakai tanggal DB/klinik, tanpa penutupan fixture Oktober; kalender tidak mengklaim setiap tanggal punya slot sebelum hari tersebut diperiksa.

Komponen picker/calendar/review tetap reusable. Reschedule masih preview fixture sampai M18; opsi legacy dipertahankan untuk screen tersebut. Review/Confirm/create booking tetap preview sampai M15. Cache availability bukan reservasi atau jaminan tidak terjadi race. Data reminder fixture pada Review diganti identitas akun/saved contact, tanpa mengklaim pengiriman pesan live.

## Validasi

```sh
bun run test:availability
```

Empat unit checks menguji durasi/buffer, half-open adjacency, interval kerja/jeda, appointment blocking, Any union, priority exception, elapsed times, offset timezone, DST gap dan ambiguity.

DB/API/browser pada server pengguna localhost:3000 memeriksa catalog scope/no-store, input clinic asing, appointment yang memblokir dan dilepas setelah cancel, blokir dokter dibanding Any, penutupan clinic, pergantian pilihan yang menghapus waktu, empty slots dan mobile overflow. Record di workspace sintetis dibersihkan. Lint/scoped TypeScript lulus; tidak menjalankan full build, migration, seed ulang atau server baru.
