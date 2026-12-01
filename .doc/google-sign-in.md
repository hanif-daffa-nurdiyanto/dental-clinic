# Google sign-in (M27)

## Konfigurasi

GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET dibaca server dari env. Pair tidak lengkap membuat provider/configured false, bukan Connected palsu; UI menonaktifkan aksi live dengan pesan. Tidak ada secret/client ID dikirim melalui endpoint status atau dicatat oleh script. Nilai asli .env.local tidak ditulis ulang atau ditampilkan.

Buat OAuth client Web application dengan origins dan callback berikut. APP_URL/BETTER_AUTH_URL harus mengikuti origin environment yang sedang dijalankan; restart dev server oleh developer bila env yang dipakai proses lama belum berubah.

| Environment | JavaScript origin | Redirect URI |
| --- | --- | --- |
| Local | http://localhost:3000 | http://localhost:3000/api/auth/callback/google |
| Production | https://dental-clinic.crackincode.com | https://dental-clinic.crackincode.com/api/auth/callback/google |

Callback native mengikuti [Better Auth Google documentation](https://better-auth.com/docs/authentication/google). Authorization code, state, nonce/PKCE, token exchange dan verified profile ditangani library, tanpa token OAuth buatan aplikasi. Provider meminta profile/email standar; scope tambahan dan ID-token shortcut ditolak pada public action agar UI memakai flow browser yang sama. Google provider memerlukan email terverifikasi, prompt select_account dan tidak mengimpor foto provider ke avatar pasien. encryptOAuthTokens diaktifkan lewat library; token tidak masuk DTO/browser response aplikasi. Native HTTP get-access-token/refresh-token/account-info yang tidak dibutuhkan portal dinonaktifkan; internal callback exchange tetap dikelola library.

## Login dan onboarding

Login normal memakai signIn.social. Callback sukses menuju /auth/complete di dalam Suspense lalu getMe/postLoginPath: pasien selesai onboarding ke safe returnTo, pasien parsial ke tahap tersimpan, user baru ke Create account. Profil tidak dibuat otomatis dari foto/nama Google. Wizard meminta data pasien yang belum ada, email terkunci pada identitas sesi; password tidak diminta ulang untuk user OAuth yang sudah authenticated. Registration clinic tetap memakai konfigurasi M09/M10 yang telah ada.

Auth callback error menuju halaman /auth/google-error. Hanya kode allowlist dipetakan ke pesan; error_description/raw provider payload tidak dirender. Cancellation/unknown error tetap memberi retry/back action, link-intent kembali ke Settings. Callback URL/return path di UI dibuat internal dan returnTo disaring safePortalPath; state/origin validation native tidak diganti.

## Link dan disconnect

Settings memuat GET /api/auth/google, private/no-store dengan strict query dan own validated auth session. DTO hanya configured/demo/authenticated/connected/account DB ID/canDisconnect; tidak mengembalikan provider subject, credential hash, token atau scope/provider response. Connected berasal dari account row server; memulai OAuth tidak mengubahnya.

Mengikuti [Better Auth account-linking options](https://better-auth.com/docs/concepts/users-accounts): enabled true, disableImplicitLinking true, allowDifferentEmails false, allowUnlinkingAll false dan updateUserInfoOnLink false. Login Google dengan email akun password yang belum ditautkan menghasilkan account_not_linked; sign in dengan metode lama lalu Connect Google di Settings. Tidak menggabungkan akun/email secara diam-diam dan tidak mengganti profil/avatar yang sudah ada saat linking.

Connect memakai linkSocial native dan membutuhkan portal patient aktif normal. Pilih Google dengan email portal yang sama. Sign-in/social ketika sudah authenticated ditolak agar tidak menjadi pengganti aksi Connect. Auth hooks memeriksa demo/closed/session/access kembali; token/state tidak diterima dari simulasi demo.

Disconnect memakai unlinkAccount native, konfirmasi UI dan fresh-session middleware library. Guard hanya mengizinkan own Google account dan masih ada credential password yang terisi; unlink credential/metode terakhir/foreign account tidak diperbolehkan melalui aksi ini. Google-only account tidak diberi tombol disconnect aktif. M26 belum menyediakan set/change password; jangan mengklaim metode alternatif tersedia sampai memang tersimpan.

## Demo dan fitur terkait

Anonymous login dengan MODE_DEMO=true atau principal isDemo menggunakan tombol berlabel Simulate. Aksi hanya menampilkan status simulasi lokal, tidak mengirim OAuth/link request atau menyimpan Connected palsu. Native action/callback guard juga menolak live Google pada demo. Normal principal dapat mengelola koneksinya sendiri; callback production dan mode normal harus memakai environment yang benar.

M30 export creation memerlukan password. Google-only account kini diberi canVerifyPassword false dan Request my data dinonaktifkan dengan alasan, bukan meminta password yang tidak dimiliki. Alternative provider reauthentication atau set-password flow perlu milestone lanjutan; unduhan export milik sesi yang masih valid tidak diubah. Closure live tetap nonaktif karena kebijakan retensi belum disetujui. Tidak mengerjakan M13/M26 atau mengaktifkan two-step/SMS.

## Validasi dan batasnya

`DB_MAINTENANCE_ENABLED=true bun run test:google` memakai normal users/clinic sementara pada target development. Script memaksa mode normal hanya di proses uji, tidak menulis env pengguna: configured provider initiation, Google URL/redirect/state/PKCE tanpa menampilkan nilainya, explicit link policy, no Connected on initiation, own disconnect/last method/foreign denial, onboarding redirect, demo block dan invalid callback. Account rows sintetis dipakai hanya untuk menguji status/unlink, bukan dianggap bukti Google consent. Seluruh data uji dibersihkan.

Browser localhost:3000 pengguna lulus status DB, native disconnect UI, disabled last-method, Google-only privacy helper, real local OAuth-initiation endpoint (external redirect ditahan oleh harness), sanitized error page, demo simulation/no OAuth calls dan mobile. TypeScript/scoped lint/diff checks lulus, tanpa full build/server baru.

User mengonfirmasi consent/callback Google asli berhasil sampai Create account setelah merestart server dengan env normal. Itu memverifikasi alur sign-in asli dengan credential yang disediakan; Settings linking dengan Google account riil berbeda/email mismatch belum diuji langsung, aturan native dan guard-nya diuji terarah. Deployment domain production belum diuji atau dipublikasikan oleh task ini.


Update M13 (2026-12-01): batas historis Google-only di atas kini memiliki jalur setup password melalui Forgot password dan inbox email akun. UI privacy menautkan jalur ini; native reset membuat credential bila belum ada, lalu verifyPassword/export dapat digunakan. Provider reauthentication dan M26 tetap belum diimplementasikan. Domain Resend verified dan sender dikonfigurasi; uji inbox riil ditunda oleh pengguna. Detail `.doc/password-reset.md`.
