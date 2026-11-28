# Schema scheduling — M04

## Model dan scope

Migration `20261128020000_scheduling` menambahkan:

- Dentist dan Service, berscope Clinic, slug unik per klinik, status aktif, serta catalog metadata.
- DentistService, penghubung dokter-layanan yang boleh dipesan. Composite FK memastikan dokter dan layanan berasal dari klinik sama.
- AvailabilityRule: jadwal mingguan dokter berupa weekday 0=Sunday hingga 6=Saturday, menit lokal 0–1440, dan interval awal slot. Beberapa window dapat dipakai untuk memisahkan jam sebelum/sesudah istirahat. Duplicate window identik ditolak; rule tumpang tindih perlu di-union/deduplicate oleh availability engine M14.
- ScheduleException: interval UTC BLOCKED/AVAILABLE. Dentist nullable hanya untuk BLOCKED seluruh klinik; AVAILABLE harus untuk dokter tertentu.
- Appointment: identitas pasien/dokter/layanan, reference unik, idempotency, snapshot biaya/durasi/buffer, version, status, catatan, dan preferensi reminder.
- AppointmentEvent: event berurutan per versi appointment, actor opsional, status sebelum/sesudah, snapshot JSON sebelum/sesudah, dan alasan.

Composite FK pada appointment menjamin pasien, dokter, layanan, dan eligibility berasal dari klinik yang sama. Foreign key Restrict menjaga data yang masih dirujuk history; catalog ditandai nonaktif alih-alih dihapus. Event juga terikat pada klinik appointment; actor auth yang dihapus menjadi null.

## Interval, uang, dan snapshot

- startsAt/endsAt serta blockedStartsAt/blockedEndsAt memakai `timestamptz(3)` dan input timestamp UTC. Timezone Clinic digunakan service untuk konversi dari kalender/jam lokal.
- Waktu selesai harus tepat startsAt + durationMinutes. Batas blocked memasukkan buffer sebelum/sesudah, dengan CHECK agar tidak bisa menyimpan batas reservasi yang lebih sempit dari snapshot.
- Appointment menyimpan nama layanan, durasi, buffer, price type, estimasi minor units, dan currency. Perubahan catalog tidak otomatis mengubah snapshot booking lama. Service M15 menghitung snapshot server-side dari catalog saat booking.
- Price type FIXED/FROM memerlukan nilai nonnegatif; FREE harus 0; QUOTE harus null. Uang memakai integer minor units, misalnya PHP 1,200 = 120000 centavos, bukan float.
- Any available dentist tetap memiliki dentistId non-null ketika appointment disimpan. Backend M15 harus memilih resource nyata dalam transaksi; flag anyAvailableDentist mencatat preferensi awal. Appointment tanpa dokter tidak boleh dianggap telah memesan kapasitas.

## Jaminan bentrok PostgreSQL

Migration memasang extension `btree_gist` dan exclusion constraint `appointment_dentist_no_overlap`:

```sql
EXCLUDE USING gist (
  "clinicId" WITH =,
  "dentistId" WITH =,
  tstzrange("blockedStartsAt", "blockedEndsAt", '[)') WITH &&
) WHERE ("status" <> 'CANCELLED')
DEFERRABLE INITIALLY IMMEDIATE
```

Interval setengah terbuka mengizinkan booking baru mulai tepat setelah batas buffer sebelumnya. Jadwal dengan waktu mulai berbeda tetapi interval bertumpuk tetap ditolak, termasuk ketika dua transaksi masuk bersamaan. CANCELLED melepas reservasi; COMPLETED/NO_SHOW tetap menjaga history alokasi waktu.

Constraint ini melindungi resource dokter. Validasi jam kerja, exception, tanggal booking yang diizinkan, policy pasien, dokter/layanan aktif, dan cutoff merupakan tanggung jawab service M14–M18; belum ada endpoint booking aktif pada M04.

Exclusion/CHECK constraints adalah SQL khusus yang tidak diekspresikan penuh oleh Prisma schema. Selalu review migration berikutnya agar constraints tetap dipertahankan. Jangan mengganti migration dengan db push atau merekonstruksi database hanya dari schema Prisma tanpa SQL tersebut. PostgreSQL target baru memerlukan ketersediaan/izin memasang extension btree_gist; migration gagal secara atomik bila prasyarat tidak terpenuhi, tanpa melemahkan proteksi overlap.

## Idempotency dan lifecycle

- `(patientId, idempotencyKey)` unik; key tidak kosong. requestHash adalah SHA-256 hex dari payload canonical yang dibuat server. M15 harus mengembalikan booking existing untuk key/hash sama dan menolak key sama dengan payload berbeda; unique constraint sendiri bukan keseluruhan flow idempotency.
- Reference appointment unik dan tidak memuat credential.
- Status: CONFIRMED → CANCELLED / COMPLETED / NO_SHOW. Terminal status tidak diubah kembali oleh flow pasien. Reschedule mengubah jadwal saat CONFIRMED, bukan membuat status RESCHEDULED.
- cancelledAt/completedAt/noShowAt harus konsisten dengan status lewat DB CHECK. Transition service, hak pengguna, dan cutoff tetap akan ditegakkan pada milestone mutasi.
- Clinic cancellationNoticeMinutes default 1440 (24 jam sesuai agreement desain), dapat dikonfigurasi per klinik; tidak dipakai sebagai hardcode tanggal source SVG.
- Version mulai 1; mutasi berikutnya memakai predicate versi lama, increment version, dan event dengan versi baru. Event `(appointmentId, version)` unik dengan kombinasi type/status yang divalidasi DB.
- Create: appointment + CREATED event dalam satu transaksi. Cancel: status/timestamp/version + CANCELLED event dalam transaksi. Reschedule: jadwal/snapshot/version + RESCHEDULED event dalam transaksi, dengan previousData/nextData terbatas pada data appointment.
- Constraint belum mewajibkan keberadaan event untuk setiap insert atau auto-increment versi; service M15–M18 bertanggung jawab atas atomisitas dan sanitasi payload event. Event diperlakukan append-only oleh service, bukan endpoint edit pasien.

## Pemeriksaan

```bash
# Target development/test/demo harus sudah diverifikasi; opt-in hanya untuk command ini.
DB_MAINTENANCE_ENABLED=true bun run db:migrate
DB_MAINTENANCE_ENABLED=true bun run test:scheduling
```

`test:scheduling` membuat clinic/patient/dentist/service sementara yang berbeda setiap run, lalu memeriksa:

- Durasi berbeda, overlap tanpa waktu mulai sama, buffer, boundary berurutan, dan dokter berbeda.
- Dua insert serentak menghasilkan satu pemenang; key idempotency duplikat ditolak.
- Cancel melepas slot; reschedule bentrok rollback jadwal serta event; reschedule valid commit keduanya.
- Isolasi klinik, eligibility dokter-layanan, snapshot/status invalid, harga FREE invalid, weekday, serta exception klinik.

Seluruh record milik pemeriksaan dibersihkan melalui transaksi setelah selesai. Ini bukan seed showcase dan tidak menghubungkan UI booking ke DB. Tidak menjalankan reset atau menghapus record lain.

Referensi: [PostgreSQL range constraints](https://www.postgresql.org/docs/current/rangetypes.html#RANGETYPES-CONSTRAINT), [btree_gist](https://www.postgresql.org/docs/current/btree-gist.html), [Prisma v7 custom migrations](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/customizing-migrations).
