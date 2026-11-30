# Cancel appointment (M17)

`POST /api/appointments/[appointment-id]/cancel` menerima `idempotencyKey` UUID, `expectedVersion`, dan `reason` opsional/null dari pilihan modal. Identitas pasien/klinik/workspace berasal dari sesi, bukan body. Origin diperiksa dan response private/no-store; ID asing dan tidak ada sama-sama 404.

Pembatalan hanya untuk CONFIRMED, version sesuai, sebelum startsAt dan sebelum `startsAt - cancellationNoticeMinutes` dari policy klinik saat transaksi. Timestamp disimpan UTC dan label deadline/tanggal menggunakan timezone klinik. Tepat pada cutoff ditolak. Status completed, no-show, cancelled dan request stale ditolak 409 tanpa event tambahan. Deadline yang sudah lewat mengarahkan pasien menghubungi klinik.

Transaksi memakai advisory lock user lalu clinic dengan urutan yang sama seperti create/reset, disusul lock appointment milik pasien. Status CANCELLED, cancelledAt, cancellationReason, kenaikan version dan event CANCELLED disimpan atomik. Tanggal/snapshot harga/reference tetap; predicate exclusion database melepaskan interval CANCELLED sehingga slot dapat ditawarkan kembali.

Event menyimpan key dan hash request. Retry key/payload identik mengembalikan detail existing, termasuk setelah cutoff atau perubahan policy; payload berbeda pada key sama ditolak. Request baru setelah cancelled tetap ditolak. Tidak membutuhkan perubahan schema atau migration.

Modal reusable mendukung pending, reason opsional tanpa pilihan awal, dan error server. UI menunggu respons sukses sebelum mengganti status. Network/5xx mempertahankan key/body untuk Retry cancellation; pilihan alasan terkunci supaya retry identik. In-flight promise mencegah double-submit. Sukses memperbarui cache detail dan menginvalidasi query list/count, availability serta aggregate lain. Banner timestamp, alasan dan history tampil setelah refresh. Aggregate Home masih mengikuti M31; invalidasi tidak mengubah fixture menjadi data aktual.

Validasi terarah:

```sh
DB_MAINTENANCE_ENABLED=true bun run test:appointments:cancel
```

Check membuat dua workspace sintetis sementara lalu membersihkannya. Memeriksa auth/Origin, scope 404, strict input, stale version, retry bersamaan/satu event, reason/timestamp/version, slot release, list/detail readback, terminal statuses, cutoff dan retry setelah policy berubah. Tidak mengirim pesan atau memproses pembayaran. M13 tetap ditunda; reschedule aktual dikerjakan M18.

Browser localhost:3000 memverifikasi Keep appointment, modal mobile, optional reason, respons putus setelah commit, retry identik/satu event, acknowledgement dan refresh. Scoped TypeScript/lint lulus; tanpa full build, migration/seed atau restart server.
