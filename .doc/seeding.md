# Seeder inti (M06)

Seeder modular berada di `prisma/seed/`: identity, catalog/jadwal, onboarding/kesehatan, dan booking. Entrypoint `prisma/seed.ts` dijalankan melalui Prisma CLI.

## Menjalankan

1. Siapkan database development/test/demo dan terapkan migration sesuai `database-setup.md`.
2. Pastikan `DATABASE_TARGET` sesuai, `DB_EXPECTED_DATABASE` cocok dengan database koneksi aplikasi/direct, serta `NODE_ENV` bukan production.
3. Isi `SEED_DEMO_PASSWORD` dengan nilai acak 12–128 karakter di `.env.local`. Nilai ini wajib untuk seed saja, harus konsisten untuk run berikutnya, dan tidak boleh memakai prefix `NEXT_PUBLIC_`.
4. Jalankan dengan opt-in sementara:

```sh
DB_MAINTENANCE_ENABLED=true bun run db:seed
```

Untuk verifikasi dua seed berturut-turut pada dataset template yang belum ditambah data lain:

```sh
DB_MAINTENANCE_ENABLED=true bun run test:seed
```

Verifikasi membandingkan seluruh record, hash credential, dan timestamp di memori; hanya ringkasan aman yang dicetak. Command ini mempertahankan dataset seed, bukan membersihkannya. Tidak menjalankan reset/drop/delete atau request Pexels.

## Dataset

- Klinik sintetis `seed-core-clinic`, timezone `Asia/Manila`.
- Dokter Maria Santos dan Paolo Lim; 6 layanan dengan harga integer minor units PHP dan eligibility masing-masing dokter.
- 24 aturan jadwal Senin–Sabtu, 09:00–12:00 dan 13:00–18:00; interval slot 30 menit; 2 exception blokir.
- 3 pasien: Andrea (7 jawaban kesehatan dan 4 skip), Jamie (11 jawaban), Alex (draft onboarding tahap agreement).
- Agreement terbit beserta hash konten, 2 acceptance, 3 health profile, 2 kontak darurat, 1 draft tanpa password.
- 6 appointment Andrea: 2 confirmed mendatang, 2 completed, 1 cancelled, 1 no-show, dengan snapshot layanan/harga dan 10 event riwayat.
- Total 81 record pada template baru.

Email sintetis: `andrea.demo@example.invalid`, `alex.demo@example.invalid`, `jamie.demo@example.invalid`. Ketiganya memakai password seed lokal yang di-hash dengan `better-auth/crypto`. Nama, telepon, kontak, dan informasi medis adalah fixture demonstrasi; jangan mengirim pesan ke nomor fixture.

## Perilaku seed ulang

Semua record memakai stable ID/unique key dan create-only upsert (`update: {}`). Seeder tidak mengembalikan perubahan pengguna ke nilai fixture. Identitas/ownership yang bentrok atau credential berbeda menyebabkan transaksi gagal, bukan ditimpa. Mengganti password env setelah seed pertama tidak merotasi password account; gunakan alur pemulihan auth pada milestone terkait.

Seluruh seed bersifat atomik dan memakai advisory transaction lock untuk mencegah dua proses seed saling balapan. Nilai tanggal dihitung dari tanggal lokal klinik pada seed pertama (`Clinic.createdAt`). Anchor tetap pada seed ulang; hari Minggu digeser ke Senin sehingga appointment tidak jatuh pada hari tutup. Seed ulang tidak menggeser appointment ke masa depan saat dataset menua.

Guard menolak target production/unclassified, nama DB tidak cocok, dan maintenance tanpa opt-in. File `.env.local` tetap ignored; flag maintenance permanen tetap false. Pada setup lokal M06, credential seed acak ditambahkan tanpa mencetak nilainya.

## Batasan dan berikutnya

M06 menyediakan template DB. UI masih memakai fixture sampai milestone integrasi masing-masing. Template belum merupakan workspace pengunjung: jangan memakai akun template sebagai entry demo publik. Isolasi workspace dan proteksi template dikerjakan pada M07, prefill/entry demo pada M08. Foto opsional dari Pexels mengikuti M32; seed inti tidak bergantung pada API eksternal.
