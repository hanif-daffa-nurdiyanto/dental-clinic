# Reschedule appointment (M18)

## Aturan dan API

`GET /api/appointments/[appointment-id]/reschedule/availability?date=YYYY-MM-DD&dentistId=...` menghitung slot dari engine booking yang sama. Appointment asal diperiksa terhadap pasien/clinic/workspace sesi sebelum dikecualikan dari interval terpakai. Endpoint availability booking umum tetap menghitung semua appointment; client tidak dapat mengecualikan ID bebas. Key cache reschedule menyertakan appointmentId agar hasilnya tidak tercampur dengan create booking.

`POST /api/appointments/[appointment-id]/reschedule` menerima UUID idempotencyKey, expectedVersion, startsAt UTC dan dentistId/null (Any). Origin diperiksa; input strict menolak serviceId atau identitas scope dari client. Response private/no-store; foreign/missing appointment sama-sama 404.

Layanan tidak dapat diganti dalam reschedule. Nama layanan, harga/currency, durasi, buffer, reference, notes dan reminder preferences mempertahankan snapshot appointment asal. Layanan dan dokter tujuan harus masih aktif/eligible. Availability memakai durasi/buffer snapshot, termasuk bila catalog berubah sejak booking dibuat. Any memilih dokter eligible tersedia dalam urutan stabil.

CONFIRMED saja dapat diubah, sebelum waktu mulai dan sebelum cutoff berdasarkan cancellationNoticeMinutes clinic saat transaksi. Jadwal tujuan harus masih di masa depan, dalam horizon 120 hari, dan lolos availability terkini. Jadwal/dokter sama ditolak. Stale version, slot direbut, terminal status dan cutoff memberi error tanpa mengganti jadwal lama.

## Transaksi dan retry

Lock mengikuti urutan user → clinic → appointment sesuai create/cancel/reset. Availability diperiksa ulang di dalam transaksi dengan exclusion hanya pada appointment asal yang terotorisasi. Update waktu/dokter/blocked interval/version dan event RESCHEDULED atomik; exclusion constraint database tetap pengaman terakhir. Event menyimpan previous/next schedule, actor sesi serta key/hash request. Retry identik tidak menambah event, termasuk setelah cutoff; key sama dengan payload berbeda ditolak. Respons replay menunjukkan detail appointment terkini bila kemudian telah berubah lagi.

Dua mutasi yang berebut interval dokter sama diserialisasi; pihak yang kalah mempertahankan jadwal semula. Tidak ada delete/recreate appointment atau migration baru.

## UI

Route reschedule memakai pemeriksaan ownership server dan Suspense untuk params/session. Detail aktual memiliki link Reschedule appointment. Screen memakai ulang useLiveBooking, BookingSelect, ServicePicker, BookingCalendar dan TimePicker, dengan layanan asal saja serta preferred dentist awal dari appointment.

UI menyediakan pending/error, tautan kembali, refresh detail saat conflict/stale, dan acknowledgement hasil DB. Network/5xx mempertahankan request yang sama untuk Retry reschedule dan mengunci edit sampai hasil jelas. Double-submit memakai in-flight guard. Setelah sukses cache detail diisi dan query lain diinvalidasi, termasuk list/count/availability/aggregate. Detail dapat direfresh dengan jadwal dan timeline baru. Aggregate Home masih M31; invalidasi tidak mengganti isi fixture menjadi data DB. Tidak ada email/SMS atau pembayaran yang dikirim/diproses.

## Pemeriksaan

```sh
DB_MAINTENANCE_ENABLED=true bun run test:appointments:reschedule
```

Check membuat dua workspace sintetis sementara lalu membersihkannya. Meliputi scoped exclusion/ownership, auth/Origin/input strict, stale/unchanged/status/cutoff, retry bersamaan/satu event, snapshot/readback, interval asal tersedia kembali, tujuan terblokir, serta race dua reschedule dengan jadwal pihak kalah tetap utuh.

M13 tetap ditunda. Berikutnya M19 — Health profile dan emergency contact.

Browser localhost:3000 lulus untuk detail → reschedule, picker reusable, respons putus setelah commit, retry identik/satu event, acknowledgement, detail/refresh jadwal baru dan mobile tanpa overflow/page error. TypeScript/lint lulus; tanpa full build, migration/seed atau restart server.
