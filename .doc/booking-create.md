# Create booking transaksional (M15)

## Request dan otorisasi

`POST /api/booking/create` membutuhkan Origin aplikasi/auth tepercaya dan `requirePortalPatient`. Patient/clinic/workspace berasal dari session. Body strict hanya menerima idempotencyKey UUID, serviceId, dentistId nullable (Any), startsAt UTC dari availability, quote yang dilihat pengguna, notes dan preferensi reminder. Scope pasien/clinic, harga akhir, durasi final dan event tidak dapat diinjeksi client.

Quote berisi durationMinutes, priceType, priceMinor dan currency. Server membandingkannya dengan service DB aktif agar perubahan harga/durasi tidak dikonfirmasi diam-diam; mismatch memberi 409 SERVICE_CHANGED. Semua snapshot yang disimpan tetap dihitung dari DB, bukan quote client. Harga memakai integer minor units.

## Transaksi dan race

1. Validasi scope, lalu lock owner user (konsisten dengan reset workspace) dan lock booking clinic.
2. Lock/read clinic, patient, service dan dokter; periksa status aktif dan onboarding.
3. Cari booking berdasarkan patient/idempotencyKey. Payload identik mengembalikan record yang sama sebelum pemeriksaan slot/harga saat ini. Payload berbeda menghasilkan IDEMPOTENCY_CONFLICT.
4. Periksa range hari klinik dan waktu masa depan. Hitung ulang slot dengan repository/engine availability M14 di dalam transaksi: working rule, exception, eligibility, durasi/buffer dan blocked appointments.
5. Preferred dentist tetap dibatasi ke dokter tersebut. Any memilih dokter tersedia dengan urutan ID stabil saat lock dipegang; kapasitas dokter lain tetap dapat dipakai untuk wall-clock time yang sama.
6. Simpan satu Appointment CONFIRMED/version 1 dan event CREATED/version 1 secara atomik. Snapshot service/durasi/buffer/harga, notes/reminder dan actor berasal dari scope/server.

Lock clinic menserialkan create service ini antar pasien, sehingga perebutan dokter yang sama dihitung ulang setelah transaksi pertama commit. Exclusion constraint M04 tetap menjadi pengaman terakhir untuk penulis lain. Mutasi scheduling/admin berikutnya harus mengikuti protokol lock yang sama; operasi DB di luar protokol tidak mendapat jaminan konsistensi business-rule yang sama. Overlap/deadlock/unique race dipetakan menjadi 409 tanpa mencetak payload DB.

Service menghasilkan reference unik TT-UUID, actual allocated dentist, UTC timestamps, harga/durasi snapshot serta cutoff cancellation menurut policy clinic. Idempotent replay mengembalikan status record aktual; tidak mengubah booking cancelled/completed kembali ke confirmed.

## Confirm dan pemulihan respons

Review memakai mutation TanStack tanpa automatic retry, dengan satu request/key stabil per percobaan. In-flight promise mencegah double-click membuat request baru. Error 4xx definitif melepaskan request agar pilihan dapat diperbaiki; conflict menginvalidasi availability. Error network/5xx dianggap belum pasti: form dikunci dan Retry confirmation mengirim payload/key yang sama, termasuk jika server sebenarnya sudah commit tetapi respons hilang.

Key/payload retry berada di memori flow; tidak menaruh notes atau credential dalam local/session storage. Setelah refresh penuh, pemulihan/list booking mengikuti M16; jangan mengartikan flow kosong setelah reload sebagai rollback booking DB.

Sukses menginvalidasi availability, appointment, Home serta query session terkait. Catalog tidak diremount saat sukses agar receipt tidak hilang akibat refresh katalog. Confirmation, dialog detail dan kalender memakai DTO appointment tersimpan (id/reference, service, dokter, tanggal, notes dan harga), bukan reference/dokter preview. Kalender memakai startsAt/endsAt UTC dan UID actual appointment. Tidak ada pembayaran atau pengiriman email/SMS; preferensinya saja yang disimpan. M13 tetap ditunda.

## Validasi dan batasan

```sh
DB_MAINTENANCE_ENABLED=true bun run test:booking:create
```

Check membuat clinic/resource/pasien sintetis sementara dan membersihkannya. Memeriksa auth/Origin/scope, snapshot harga/buffer, satu event, concurrent double-submit/key reuse, key dengan payload berbeda, preferred-doctor conflict, Any memakai dokter lain, dua pasien bersaing pada dokter sama (satu sukses), stale quote dan replay setelah harga berubah.

Browser pada localhost:3000 milik pengguna memeriksa Confirm nyata, double-click, respons yang diputus setelah server commit, retry key sama tanpa duplicate, reference/detail DB, notes/reminder serta kalender UTC aktual; tanpa page error/overflow mobile. Percobaan awal browser mendapat 500; setelah edit ulang route dan run ulang, skenario lulus tanpa restart. Penyebab awal tidak ditetapkan, diagnostik sementara dihapus, dan workspace pengujian yang sempat tertinggal dibersihkan.

Scoped lint/TypeScript lulus, tanpa build penuh, migration, seed ulang atau membuat/restart server. List/detail appointment dan integrasi Home masih milestone berikutnya: M16 akan mengganti fixture di sana. Tombol View appointment M15 menampilkan dialog receipt aktual sampai route detail DB M16 tersedia.

Pembaruan M16: list/detail sudah memakai DB dan tombol confirmation kini menuju route detail ID aktual. Dialog receipt lama dihapus. Aggregate Home tetap M31; panduan read/export terdapat di `appointments.md`.
