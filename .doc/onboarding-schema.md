# Onboarding dan health schema — M05

## Penyimpanan

Migration `20261128030000_onboarding_health` menambahkan lima model tanpa mengubah isi data atau constraints scheduling M04:

- **OnboardingDraft**: satu draft per auth user, terikat ke klinik; stage ACCOUNT/AGREEMENT/HEALTH, schemaVersion, optimistic version, serta snapshot JSON account/agreement/health. Draft sudah dapat dibuat sebelum profil Patient tersedia.
- **AgreementVersion**: versi unik per klinik, judul, array bagian dokumen, SHA-256 content hash, waktu publikasi dan status aktif. Hanya satu versi aktif per klinik melalui partial unique index.
- **AgreementAcceptance**: pasien/klinik/versi dokumen, nama tanda tangan, dua consent wajib, reminder opt-in, acceptedAt server, idempotency key, serta penarikan consent opsional.
- **HealthProfile**: satu profil per pasien, dengan field typed untuk masing-masing dari 11 pertanyaan dan detail surgery/medication. Composite FK menjaga kesesuaian klinik.
- **EmergencyContact**: satu kontak per pasien, nama/relationship/phone dan timestamp, dengan composite FK ke pasien/klinik.

Draft tidak menjadi bukti consent dan tidak mengubah status onboarding Patient. Stage pada draft hanya posisi resume; finalisasi M11–M12 tetap harus memeriksa acceptance dan state server.

## Draft dan resume

`modules/onboarding/server.ts` adalah public server entry untuk:

- `loadOnboardingDraft(headers)` mengambil draft milik user session saat ini; menolak klinik/profil nonaktif atau clinic mismatch.
- `saveOnboardingDraft(input, headers)` memvalidasi snapshot, mengambil user dari session, dan menggunakan expectedVersion untuk mencegah lost update. Create memerlukan expectedVersion=null; update harus memakai versi hasil load sebelumnya.
- Input save adalah snapshot lengkap, bukan patch sebagian. Account/agreement yang tidak disertakan menjadi object kosong; UI M10 harus mengirim snapshot seluruh bagian yang ingin dipertahankan.
- `DraftConflictError` membawa status 409 dan code DRAFT_CONFLICT. Endpoint M10 harus memetakannya ke kontrak API, kemudian meminta pengguna memuat draft terbaru.

Account draft hanya mengizinkan firstName, lastName, dateOfBirth, mobile, dan email. Password/token/session tidak boleh disimpan. Zod menolak field tambahan; DB CHECK juga membatasi key object JSON. Draft boleh berisi field belum lengkap, sedangkan validasi form final mengikuti M10.

Helper tidak menerima userId dari client dan menolak pergantian klinik pada draft existing. Tidak ada endpoint UI baru pada M05; save/resume pada layar registration baru dihubungkan M10–M12. Draft hanya bertahan melalui layanan DB ini, bukan berarti context React lama sudah otomatis persisten.

## Sebelas pertanyaan dan completion

`modules/onboarding/contracts.ts` menyediakan schema dan `getHealthProgress` bersama untuk server/client:

| Kelompok | Field pertanyaan |
| --- | --- |
| General health (4) | underDoctorCare, hadSurgery, takesMedication, allergies |
| Medical conditions (1) | conditions |
| Lifestyle (3) | smokesOrVapes, alcoholFrequency, pregnantOrNursing |
| Teeth and gums (3) | lastDentalVisit, bleedingGums, dentalAnxiety |

Boolean nullable membedakan No=false dari belum dijawab=null. Array kosong berarti belum dijawab; pilihan NONE adalah satu jawaban eksplisit. Pilihan NONE tidak dapat digabung dengan pilihan lain; elemen duplikat/null ditolak.

Completion tidak disimpan sebagai angka 7 atau 64%. Helper menghitung dari field jawaban dan mengembalikan answered/total/remaining/skipped serta hitungan kelompok. Contoh source menghasilkan 7/11; semua jawaban eksplisit menghasilkan 11/11.

SkippedQuestions menggunakan enum key dari pertanyaan yang sama, disimpan terpisah dan tidak dihitung sebagai jawaban. Pertanyaan yang sudah dijawab tidak boleh sekaligus ditandai skipped. Saat submittedAt diset, setiap pertanyaan harus dijawab atau tercatat sebagai skipped; M12 boleh menyelesaikan onboarding dengan skip sesuai desain. Sampai submission, profil dapat tetap parsial.

Perubahan pertanyaan/skema membutuhkan migration/versioning, bukan sekadar mengubah label UI. Detail kondisional dan konsistensi transisi diselesaikan service M12/M19; hanya data profil tervalidasi yang boleh dikirim ke DB.

## Agreement dan history

- Dokumen published tidak dapat diubah isi/judul/hash/nomor versi/waktu publikasinya melalui UPDATE. Pergantian isActive tetap diperbolehkan untuk publikasi versi baru.
- Acceptance hanya dapat dibuat terhadap versi yang published dan aktif pada klinik pasien, dengan acceptedAt tidak mendahului publishedAt.
- Dua consent wajib harus true dan nama tanda tangan minimal tiga karakter setelah trim. Reminder opt-in boleh false.
- Field asli acceptance tidak bisa ditimpa melalui UPDATE. Withdrawal dapat dicatat sekali dan tidak bisa dibatalkan/diganti dengan menulis ulang record.
- Partial unique index mencegah dua acceptance belum withdrawn untuk pasien/versi sama. Key idempotency unik per pasien. Re-consent setelah withdrawal memakai record/key baru, sementara signature lama tetap ada.
- Versi baru menghasilkan acceptance baru; versi/tanda tangan/timestamp lama dipertahankan. Versi lama yang inactive tetap dapat dibaca sebagai history, bukan dipakai untuk consent baru.
- Isi/hash dokumen harus disiapkan dari konten canonical oleh seeder/service. Hash adalah identitas konten, bukan tanda tangan digital tersertifikasi.
- FK Restrict melindungi profil/dokumen yang dirujuk. Tidak ada endpoint penghapusan history pasien. Trigger berfokus pada larangan overwrite; delete internal tetap dibutuhkan untuk cleanup data test dan tidak menjadi izin delete bagi pengguna. Kebijakan retensi/withdrawal live tetap M30.

Semua constraints/trigger khusus PostgreSQL berada dalam SQL migration, bukan hanya Prisma schema. Migration berikutnya harus mempertahankannya; jangan menggunakan db push untuk menggantikan history migration.

## Pemeriksaan

```bash
bun run test:onboarding
DB_MAINTENANCE_ENABLED=true bun run test:onboarding:db
```

Unit checks menghitung 0/7/11 jawaban, membedakan false/null/NONE, memeriksa skip/duplikasi, dan menolak password dalam draft. Integration check memakai session auth nyata dengan record sintetis: save/logout/login/load draft, stale version conflict, password whitelist DB, profil parsial dan submission dengan skip, FK klinik, emergency contact, immutable consent, history versi baru, dan withdrawal satu arah.

Semua record uji dibersihkan. Belum ada seeder permanen atau perubahan UI. Data contoh penuh berikutnya dikerjakan pada M06; acceptance endpoint dan sinkronisasi Health profile pada milestone masing-masing.
