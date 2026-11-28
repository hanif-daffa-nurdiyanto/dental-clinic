# Login dan proteksi portal (M09)

## Halaman dan boundary

Semua route pasien (Home, booking, appointments/detail/reschedule, dental record/visit summary, health profile, settings) memakai `PortalPage` dari public entry server UI auth. Komponen ini memasang Suspense sebelum membaca headers/session dan tidak memakai cache global untuk otorisasi. Pemeriksaan berada di setiap page, bukan hanya layout yang dapat dipakai ulang pada navigasi.

Login membaca `searchParams` di komponen async di bawah Suspense. Detail/reschedule tetap memiliki loading boundary untuk params dinamis. Tidak menonaktifkan instant navigation dengan `instant=false`.

- Anonim/expired: menuju `/login?returnTo=...`.
- Session valid tanpa profil: `/create-account`.
- ACCOUNT_CREATED: `/clinic-agreement`.
- AGREEMENT_ACCEPTED: `/health-check`.
- COMPLETED dan akses aktif: halaman portal yang dituju.
- Profile/clinic/workspace nonaktif, expired, template, atau scope tidak cocok: `/access-unavailable`, dengan logout dan jalan kembali ke login.

Guard client di bawah guard server hanya menampilkan konten saat user/session auth sesuai identitas server. Setelah logout/pergantian session, konten lama dari history/router cache disembunyikan dan diarahkan ke login. Timer mengikuti expiry session tanpa polling tambahan; saat waktunya habis konten disembunyikan dan session di-refresh. Otorisasi setiap request tetap dilakukan di server, bukan dipercaya dari timer/client.

## Login, tujuan dan logout

Login memakai Better Auth sejak integrasi minimal M08; M09 menghubungkannya ke `GET /api/auth/destination`. Endpoint membutuhkan session valid dan menghitung tujuan dari profil aktual. Return path dibatasi ke route portal yang dikenal; URL eksternal, protocol-relative, backslash/control character, endpoint API, auth loop dan route asing kembali ke `/`.

Keep me logged in dikirim sebagai `rememberMe`. Dicentang menghasilkan cookie session persisten, tidak dicentang cookie browser-session tanpa Max-Age/Expires; expiry/revocation server tetap berlaku. Error password salah tidak membocorkan keberadaan account. Login demo tetap melakukan aktivasi workspace sebelum meminta tujuan.

Session existing pada layar login demo dapat dilanjutkan melalui endpoint tujuan yang sama atau di-logout. Session normal tidak diganti ketika halaman login dibuka.

Logout sidebar/mobile/Settings membatalkan query dan membersihkan cache, mencabut session Better Auth, membersihkan kembali, lalu replace/refresh login. Kegagalan ditampilkan dan bisa dicoba ulang. Tombol tambahan di halaman akses tidak tersedia memakai komponen logout yang sama.

## Identitas dan API

Header PortalShell menerima DTO `/me` yang divalidasi server melalui provider page: nama, nomor pasien, dan inisial avatar berasal dari pasien aktif. Nilai fixture Andrea/TT-20418 di shell dihapus. Token dan password tidak dikirim dalam DTO. Greeting Home, badge jumlah appointment, serta isi fitur masih fixture sampai milestone integrasi fitur masing-masing.

`requireSession` memvalidasi auth untuk endpoint identitas. `requirePatient` memvalidasi profile/clinic/workspace dan tetap mendukung onboarding. `requirePortalPatient` menambahkan status COMPLETED untuk API data klinis; repository appointment demo kini memakainya. Resource API berikutnya tetap wajib memfilter patientId/clinicId dari helper tersebut pada setiap read/write.

`/api/me` dan `/api/auth/destination` sengaja dapat dipakai sebelum onboarding selesai; keduanya bukan endpoint data klinis. Tidak mengganti endpoint tersebut dengan redirect HTML: anonim 401, akses profile/clinic invalid 403, private/no-store. Endpoint demo tetap memakai binding/Origin/confirmation M07–M08. Auth server logic dan server UI dipisahkan agar Route Handler/CLI tidak mengimpor komponen client.

## Validasi dan batasan

```sh
bun run test:auth:navigation
DB_MAINTENANCE_ENABLED=true bun run test:auth
```

Auth integration check mencakup credential valid/invalid, hash/cookie, remember on/off, session/profile scope, tujuan seluruh status onboarding, return path eksternal, profile nonaktif, expiry dan signout revocation. Data uji dibersihkan. Check navigation memeriksa allowlist path dan penolakan redirect/auth loop.

Browser memeriksa redirect anonim dari Settings, login salah/valid kembali ke Settings, cookie nonpersisten, header memakai nama/nomor DB yang diubah khusus pengujian, detail dinamis tanpa page error, logout dan Back tanpa konten privat, redirect onboarding belum selesai, serta layar akses nonaktif. Lint dan scoped TypeScript lulus. Tidak menjalankan full build atau migration baru.

M10–M12 akan mengganti registration/agreement/health preview dengan persist/finalisasi nyata; hingga itu status onboarding DB tidak berubah hanya karena tombol preview ditekan. Proteksi M09 sengaja mengikuti status DB. Isi fitur portal tetap memakai fixture hingga milestone masing-masing; guard UI tidak menggantikan otorisasi repository/API data yang akan ditambahkan.
