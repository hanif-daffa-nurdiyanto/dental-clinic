# Health profile dan emergency contact (M19)

`GET /api/health-profile` membaca jawaban onboarding dan contact dari satu snapshot RepeatableRead. Scope selalu pasien/clinic/workspace sesi yang sudah menyelesaikan onboarding. Query identitas tambahan ditolak; response private/no-store.

`PATCH /api/health-profile` menerima discriminated input:

- `kind: answers`, jawaban dari kontrak Health check yang sama, expectedVersion dan requestKey UUID.
- `kind: contact`, contact `{name, relationship, phone}` atau null untuk menghapus, expectedVersion dan requestKey UUID.

Origin wajib sesuai app/auth URL. Pasien tidak dapat mengirim patientId/clinicId/userId untuk mengganti target. Name/relationship/phone di-trim, dibatasi panjang, dan phone diperiksa format serta jumlah digitnya. Jawaban memakai enum/aturan NONE eksklusif, skipped-vs-answered dan validasi finish yang sama dengan onboarding: jawab atau secara eksplisit skip setiap pertanyaan, dengan detail wajib jika surgery/medication Yes. Detail lama dibersihkan saat jawabannya berubah menjadi No. Skipped/unanswered tidak ditafsirkan sebagai tidak mempunyai kondisi/alergi.

Mutasi memakai advisory user lock yang sama dengan demo reset, share lock clinic/patient dan row lock health profile. Resource aktif/scope/onboarding diperiksa ulang dalam transaksi. Perubahan jawaban/contact, profile version/updatedAt serta audit atomik. submittedAt awal dan onboardingStatus tidak ditimpa. Global version melindungi jawaban dan contact dari overwrite antar tab; request stale menghasilkan 409 dan memerlukan reload sebelum menyimpan lagi.

Audit `health_profile_change` mencatat actor dari sesi, patient/clinic, version, requestKey/hash, changedFields dan timestamp. Tidak menggandakan nilai medis/contact lama/baru dalam audit. Composite FK membatasi patient/clinic, unique patient/version dan patient/requestKey mencegah duplikasi. Retry key/payload identik mengembalikan profil terkini tanpa audit baru; key sama dengan payload berbeda ditolak. Demo reset/cleanup menghapus audit sebelum graph patient dihapus. Tidak menyediakan endpoint edit audit bagi pasien.

UI memakai query/mutation TanStack, memperbarui cache profil dari respons sukses dan menginvalidasi query terkait. Progress/completion dihitung dari kontrak pertanyaan; tidak memakai angka completion fixture. Dialog memakai komponen HealthAnswerFields yang juga digunakan Health check, sehingga semua kelompok pertanyaan bisa diedit tanpa form terpisah. Version awal dialog dibekukan agar refetch background tidak membuat draft lama menimpa perubahan baru. Error mempertahankan draft, dengan Reload saved profile untuk membaca hasil terbaru. Network/5xx mempertahankan request untuk Retry save dan mengunci edit; in-flight guard mencegah submit ganda. Tidak menutup dialog atau menampilkan sukses sebelum acknowledgement.

Aside progress/contact mengikuti data aktual dan sticky saat tampil sebagai kolom kanan. Highlight, label pertanyaan, last updated dalam timezone clinic, count answered/skipped/remaining dan contact berubah setelah save serta bertahan setelah refresh. Form partial tetap memakai skip eksplisit; menyimpan tidak mengubah pertanyaan kosong menjadi No.

## Database dan validasi

Migration additive `20261130010000_health_profile_changes` sudah diterapkan pada database development dengan guard maintenance. Prisma client sudah di-generate. Cache singleton development kini diperiksa terhadap model hasil generate agar penambahan model tidak terus memakai client lama pada dev server berjalan. Ini menangani error TypeError delegate model baru yang terverifikasi saat browser save, tanpa menjalankan atau merestart server. Perubahan field pada model yang sudah ada tetap dapat memerlukan reload proses development.

```sh
DB_MAINTENANCE_ENABLED=true bun run test:health:profile
```

Check membuat dua workspace sintetis dan membersihkannya. Meliputi auth/Origin/input strict, kontrak jawaban/progress/detail cleanup, write/readback, version conflict, retry identik/satu audit, race edit berbeda, contact save/removal dan isolasi pasien. Browser localhost:3000 memeriksa shared editor, highlight/progress, respons putus setelah commit dan retry/satu audit, contact save/refresh/removal, modal mobile tanpa overflow/page error serta Cancel tanpa mutasi.

TypeScript/lint lulus; tidak menjalankan full build, seed ulang atau membuat/merestart server. M13 tetap ditunda. Home aggregate mengikuti M31; milestone berikutnya M20 — Schema dan seeder klinis.
