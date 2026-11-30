# Portal navigation dan loading

Shell/sidebar/header sebelumnya berada dalam setiap screen dan di bawah Suspense pemeriksaan akses. Setiap navigasi mengganti shell dengan teks Checking portal access, lalu screen baru membuat shell lain. Data query yang belum tersedia juga memakai teks loading tanpa struktur konten.

Route portal sekarang berada pada grup `app/(portal)` dengan URL publik yang sama. Layout bersama memiliki PortalFrame yang persisten; sidebar, mobile menu, header, notifications dan action provider tidak dibuat ulang saat navigasi portal. PortalShell pada screen meneruskan metadata title/subtitle/actions ke frame melalui context, serta mengembalikan konten screen. Active navigation langsung mengikuti pathname, dengan metadata fallback sesuai route selama screen belum siap.

Frame memakai query bootstrap identity yang sudah ada, bukan membuat server access check baru pada layout. Auth/session dan authorization dekat data tetap dipertahankan: PortalPage pada tiap halaman memeriksa getMe/onboarding, detail melakukan ownership server, dan setiap API tetap memverifikasi session/patient/clinic/workspace. PortalSessionProvider tetap melindungi session mismatch/expiry dan cached route setelah logout. Provider identity dipisahkan dari session guard agar shell bisa memakai identity terotorisasi dari cache bootstrap tanpa menahan seluruh layout.

PortalContentSkeleton dipakai untuk route loading, pemeriksaan akses/session yang sedang berjalan, first load appointments/profile/catalog serta struktur dua kolom konten. Slot booking memiliki skeleton lokal selama availability dimuat, tanpa menampilkan angka 0 open yang seolah hasil final. Status loading tetap tersedia untuk screen reader; animasi hanya dengan motion-safe. Error dan empty state tetap eksplisit, bukan terus menampilkan skeleton ketika server gagal.

Saat bootstrap pertama kali menemukan workspace, QueryProvider masih dapat berganti scope sesuai desain isolasi cache; pergantian session/workspace/logout memang harus membuang scope lama. Navigasi biasa setelah bootstrap mempertahankan shell dan query cache. Pemeriksaan akses server masih berjalan pada navigasi; yang diubah adalah batas loading visual dan kepemilikan shell, bukan menghapus pemeriksaan akses.

## Validasi

- Local Next.js guides layout/loading/authentication dibaca sebelum perubahan. Route types diregenerasi dengan next typegen setelah perpindahan route group; tanpa full build.
- Browser localhost:3000 pengguna memegang referensi DOM sidebar/header dan memverifikasi keduanya tetap terhubung saat Home → Health profile → Appointments → Health profile → Booking.
- Respons profile ditahan: skeleton konten muncul dan navigasi tetap interaktif, title/highlight route benar; kembali ke profile memakai cache tanpa fetch profile ulang.
- Detail URL langsung, mobile menu tanpa overflow, logout dan revisit private detail yang redirect login tanpa reference appointment lulus. Data workspace sintetis dibersihkan; tidak membuat/merestart server.
- TypeScript, scoped lint dan diff check lulus. Percobaan selector awal perlu menunggu bootstrap dan memperhitungkan angka badge pada accessible name link appointments.
- Saat menambah named client exports ke modul yang sudah dimuat dev server, SSR sempat mendapat element undefined sementara client hydration menampilkan halaman. Pemisahan frame/identity context ke modul baru memulihkan SSR tanpa restart; penyebab internal tidak ditetapkan. Kandidat feedback Next.js disiapkan terpisah sesuai AGENTS, tidak dikirim otomatis.

Milestone fungsional berikutnya tetap M21; M13 masih ditunda.

## Perbaikan dynamic pathname

Runtime pathname sekarang dibaca hanya oleh PortalRouteObserver di dalam Suspense fallback null. Frame/PortalShell menerima pathname melalui state/context; chrome persisten berada di luar boundary. Ini memperbaiki Blocking Route pada dynamic appointment IDs yang belum diketahui saat prerender tanpa menonaktifkan instant navigation. TypeScript/lint dan pemeriksaan navigasi/detail/logout browser lulus; tanpa full build.
