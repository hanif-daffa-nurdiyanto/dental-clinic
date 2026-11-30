# Health check dan penyelesaian onboarding (M12)

`GET/POST /api/onboarding/health` memakai session/patient/clinic/workspace serta acceptance aktif M11. Scope tidak diterima dari request; input strict, Origin write diperiksa, response private/no-store. Draft berasal dari OnboardingDraft.healthData dan menyimpan versi, jawaban nullable, pilihan enum/array, detail serta daftar pertanyaan yang eksplisit dilewati.

## Aturan data

- Kontrak Zod M05 tetap menjadi sumber 11 pertanyaan, validasi pilihan NONE eksklusif, nilai false/null dan progress. Server mengembalikan progress yang dihitung ulang; UI menggunakan fungsi yang sama, tanpa angka fixture 7/11.
- Detail surgery/medication dibersihkan saat jawaban bukan Yes. Draft boleh Yes dengan detail belum diisi, tetapi Finish mewajibkan detail untuk kedua jawaban Yes tersebut.
- Pertanyaan belum dijawab tidak dianggap No atau NONE. Pengguna dapat mengonfirmasi checkbox untuk melewati pertanyaan yang tersisa. Server mewajibkan seluruh pertanyaan dijawab atau tercantum dalam skippedQuestions; pilihan terjawab sekaligus skipped ditolak. Daftar skip parsial existing tetap dipertahankan saat draft dimuat.

## Persist dan finalisasi

Editor memakai TanStack Query berscope dan autosave 450 ms dengan antrean serial serta expectedVersion. Save and exit/Back menunggu save, kemudian menavigasi tanpa signout. Refresh saat dirty/pending mendapat native warning; tunggu Saved untuk konfirmasi server. Konflik/kegagalan menghentikan write sampai reload, mengikuti pola agreement M11.

Finish memeriksa acceptance/status kembali dalam transaksi owner lock, dengan share lock pada dokumen/acceptance agar penarikan/pergantian dokumen tidak meloloskan finalisasi yang basi. Upsert HealthProfile, submittedAt server, draft/version dan status Patient COMPLETED atomik. Dua Finish identik mengembalikan satu submission; request berbeda setelah completed tidak dapat mengubah profil melalui endpoint onboarding.

Setelah sukses, query session/profile/draft/Home diinvalidasi dan router menuju Home. Route guard M09 kemudian membaca status COMPLETED. Health check tidak bisa dibuka kembali untuk edit setelah selesai; perubahan profil kesehatan akan menggunakan alur M19.

## Pembacaan Health profile

`GET /api/health-profile` membutuhkan requirePortalPatient dan mengambil jawaban/kontak pasien dari scope server. UI membaca seluruh 11 jawaban, detail, progress, skip, update date dan emergency contact aktual. No, NONE, Not answered dan Skipped ditampilkan berbeda; kontak kosong tidak diganti fixture. Nilai allergy/medication/condition highlight berasal dari jawaban tersimpan.

M12 menyediakan pembacaan hasil onboarding. Edit, audit perubahan dan penyimpanan emergency contact penuh tetap M19; dialog preview lama tidak digunakan untuk mengklaim perubahan tersimpan.

## Validasi

```sh
DB_MAINTENANCE_ENABLED=true bun run test:health:onboarding
```

Check memverifikasi acceptance gate, draft parsial/resume setelah login ulang, Origin/input scope, false/null, pilihan eksklusif, pembersihan detail, stale version, explicit skip, Finish konkuren/idempotent dan pembacaan profile milik session. Record pengujian sementara dibersihkan.

Browser pada server pengguna `http://localhost:3000` memverifikasi Save and exit/resume, refresh jawaban/skip, Finish ke Home, serta Health profile berisi tujuh jawaban/empat skip setelah refresh dan tanpa overflow mobile/page error. Server tidak dibuat atau direstart oleh agent. Saat awal tidak merespons, pengguna diminta mengaktifkannya. Route baru sempat belum terdaftar pada dev server; edit ulang file membuatnya terdeteksi tanpa restart. Scoped lint/TypeScript lulus, tanpa full build atau migration baru.
