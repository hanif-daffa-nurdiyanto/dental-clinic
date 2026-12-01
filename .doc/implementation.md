# Implementation Log

Dokumen ini menjadi catatan pekerjaan berkelanjutan. Tambahkan hasil, validasi, batasan, dan langkah berikutnya setelah setiap tugas; pertahankan riwayat sebelumnya.

## 2026-11-27 — Fondasi design system dengan Tailwind CSS

Status: fondasi awal selesai; slicing halaman portal belum dimulai.

### Referensi dan pengambilan data

- [Dental Clinic Patient Portal Website UI Kit (Community) (Copy)](https://www.figma.com/design/LQcxDkJTTrCfzrRfm62mt3/Dental-Clinic-Patient-Portal-Website-UI-Kit--Community---Copy-?node-id=29-2258).
- Node tautan awal `29:2258` adalah Header, bukan keseluruhan halaman.
- Sumber komponen: Button `5:110`, Input `5:186`, Badge `5:239`; konteks dan screenshot ketiganya telah diperiksa.
- Sumber token tambahan: Sidebar `7:28` dan Home `24:870`. Letter spacing Heading/H3 dikonfirmasi lewat konteks teks `24:980`: -0.5% = -0.09px pada ukuran 18px.
- MCP digunakan untuk nilai desain yang presisi. Gunakan implementasi token dan catatan ini sebagai cache agar tidak mengulang pengambilan data yang sama. Pemeriksaan visual cukup lewat browser jika akses tersedia; sesi ini tidak menyediakan browser interaktif Figma.

### Hasil implementasi

- Menggunakan Tailwind CSS v4 yang sudah terpasang, dengan token berbasis `@theme`; tidak menambahkan dependensi aplikasi baru.
- `shared/design-system/theme.css`: sumber nilai warna semantik, tipografi, radius, tinggi input, dan focus ring.
- `shared/design-system/fonts.ts`: Geist melalui `next/font/google`, dimuat sekali dengan `display: swap` dan dipakai oleh `font-sans`.
- `app/globals.css`: impor Tailwind dan theme, gaya dasar halaman, selection, serta skema warna terang sesuai referensi.
- `shared/ui`: public interface komponen reusable `Button`, `Input`, dan `Badge` beserta tipe props.
- `modules/design-system`: modul preview dengan data fondasi dan komponen presentasi terpisah.
- `/design-system`: katalog visual; `/` sementara menampilkan katalog yang sama sampai halaman portal diimplementasikan. File route hanya menyusun modul.
- Metadata bawaan starter diperbarui untuk Dental Clinic.
- `AGENTS.md` mencatat penggunaan Tailwind, token bersama, dan kewajiban memperbarui log ini pada pekerjaan selanjutnya.

### Token warna utama

| Figma | Utility Tailwind / token | Nilai |
| --- | --- | --- |
| tt-bg-app | bg-app | #F4F6F5 |
| tt-bg-surface | bg-surface | #FFFFFF |
| tt-bg-subtle | bg-subtle | #FAFBFB |
| tt-bg-muted | bg-muted | #EAEEEC |
| tt-bg-brand | bg-brand | #103F3D |
| tt-bg-brand-subtle | bg-brand-subtle | #F0F8F7 |
| tt-bg-brand-muted | bg-brand-muted | #DDF0EE |
| tt-bg-inverse | bg-inverse | #061F1F |
| tt-bg-accent | bg-accent | #93EBC6 |
| tt-bg-accent-subtle | bg-accent-subtle | #E3FBF0 |
| tt-text-primary | text-foreground | #131918 |
| tt-text-secondary | text-secondary | #4C5754 |
| tt-text-tertiary | text-tertiary | #66726E |
| tt-text-disabled | text-disabled | #97A39F |
| tt-text-brand | text-brand-foreground | #165652 |
| tt-text-danger | text-danger-foreground | #A12B2B |
| tt-border-default | border-line | #DDE3E0 |
| tt-border-strong | border-line-strong | #C4CDC9 |
| tt-border-brand | border-line-brand | #1C6C66 |
| tt-status-success | text-success / bg-success | #1F9D6B |
| tt-status-warning | text-warning / bg-warning | #D9920B |
| tt-status-danger | text-danger / bg-danger | #D64545 |
| tt-status-info | text-info / bg-info | #2F6FED |

Token tambahan untuk teks inverse, teks pada brand/accent, ikon, dan border subtle/danger tersedia di `theme.css`. Semua nilai utama terpusat di file tersebut, tidak diduplikasi dalam data preview.

### Tipografi

Font: Geist. Ukuran dan line height berikut dalam px pada root font size 16px; implementasi memakai rem. Bobot medium pada Body dapat dipakai dengan `font-medium`.

| Utility | Ukuran / line height | Bobot |
| --- | --- | --- |
| text-heading-3 | 18 / 26 | 600 |
| text-title | 16 / 24 | 600 |
| text-body-l | 16 / 26 | 400 |
| text-body-m | 14 / 22 | 400 |
| text-body-s | 13 / 20 | 400 |
| text-label-m | 14 / 20 | 500 |
| text-label-s | 12 / 16 | 500 |
| text-button-m | 15 / 20 | 500 |
| text-button-s | 13 / 18 | 500 |
| text-caption | 12 / 16 | 400 |
| text-overline | 11 / 16 | 600 |
| text-number-l | 28 / 32 | 600 |

Letter spacing: Heading/H3 dan Title -0.005em, Number/L -0.015em, Overline 0.08em. Heading lain belum diambil; jangan menganggap katalog ini sebagai inventaris seluruh text style Figma.

### Spacing, radius, dan komponen

- Spacing Figma 0, 6, 8, 12, 16, 20px dipetakan ke skala Tailwind bawaan, misalnya `gap-1.5`, `gap-2`, `p-3`, `p-4`, `px-5`.
- `rounded-control-sm`: 8px; `rounded-control`: 12px; `rounded-pill`: 999px.
- `shadow-focus`: spread 3px, warna #8CCBC5 pada opacity 60%.
- `Button`: primary, secondary, soft, ghost, danger; ukuran sm/md/lg setinggi 32/40/48px; disabled menggunakan atribut native. Native props dan children mendukung integrasi fitur selanjutnya. Hover dan keyboard focus adalah perilaku implementasi tambahan, bukan state Figma yang telah diverifikasi.
- `Input`: tinggi 46px (`h-field`), label wajib terlihat, helper/error terhubung lewat `aria-describedby`, `aria-invalid`, native disabled, focus ring, dan ID stabil melalui `useId`. Nilai bisa controlled atau uncontrolled memakai native props.
- `Badge`: neutral, brand, success, warning, danger, info. Enam SVG dot asli disimpan di `public/design-system/` dengan ukuran native dan rendered 6×6px; tidak memakai URL sementara Figma saat runtime.

Contoh pemakaian:

```tsx
import { Badge, Button, Input } from "@/shared/ui";

<Button variant="primary" size="lg">Book appointment</Button>
<Input label="Email address" type="email" name="email" />
<Badge tone="success">Confirmed</Badge>
<p className="text-body-m text-secondary">Your next visit</p>
```

### Validasi dan perbaikan lingkungan

- `bun run lint`: lulus.
- `bun run build`: lulus, termasuk pemeriksaan TypeScript dan static generation untuk `/` serta `/design-system`.
- File hasil generate lama `types/routes.d.ts` dan `types/validator.ts` memiliki referensi relatif keliru dan memblokir build/lint. Keduanya dikecualikan secara spesifik di TypeScript dan ESLint; file route type aktif di `.next` tetap diperiksa, file generated tidak diedit manual.
- Preview desktop 1440px dan mobile 390px diperiksa memakai Chromium headless. Warna brand computed #103F3D; tinggi tombol 48/40/32px; radius tombol 12/12/8px; input 46px dengan focus ring; input dapat diketik; enam aset badge dimuat pada ukuran 6×6px; tidak ada horizontal overflow mobile atau error JavaScript.
- Stylesheet development sempat menyajikan cache lama; perubahan CSS memicu kompilasi ulang dan pengukuran development berikutnya sudah sesuai token.
- Build masih menampilkan warning Next.js tentang lockfile di direktori home yang diabaikan. Warning tidak menghalangi build; konfigurasi root dapat dirapikan terpisah.

### Langkah berikutnya

1. Ekstrak style heading lain dan aset logo/ikon yang dibutuhkan saat slicing screen pertama; utamakan pemeriksaan browser dan batasi MCP pada detail yang belum tersedia.
2. Susun shell portal (sidebar dan header) sebagai modul layout reusable, lalu implementasikan Home dari Figma.
3. Tambahkan komponen form dan interaksi lain sesuai kebutuhan screen: textarea, checkbox, radio, toggle, select, serta calendar/time slot.
4. Lanjutkan flow Get started, Booking, Appointments, Dental record, dan Profile; gunakan token/shared UI yang sudah ada dan tambahkan entri hasil serta validasi di dokumen ini.

## 2026-11-27 — Slicing Home pada `/`

Status: tampilan Home selesai; data dan aksi masih berupa frontend sesuai batasan di bawah.

### Referensi

- Screen [1.1 Home, node `24:870`](https://www.figma.com/design/LQcxDkJTTrCfzrRfm62mt3/Dental-Clinic-Patient-Portal-Website-UI-Kit--Community---Copy-?node-id=24-870).
- Menggunakan satu pengambilan `get_design_context` untuk screen Home, termasuk screenshot dan seluruh konteks komponen. Token design system sebelumnya dipakai ulang. Tidak mengulang pengambilan metadata/variables atau mengekspor screen tambahan.
- Desktop mengikuti lebar sidebar 264px, tinggi top bar 72px, padding konten horizontal 40px, jarak antarseksi 24px, card next visit 440px, dan kolom aside 360px.

### Hasil implementasi

- Route `app/page.tsx` sekarang menyusun `HomeScreen`; katalog design system tetap tersedia di `/design-system`.
- `modules/home`: hero, quick actions, smile summary, treatment plan, before-visit reminders, getting there, dan recent visits. Data tampilan dipisah di `data/home-data.ts`.
- `modules/portal`: shell reusable dengan sidebar, top bar, menu mobile, notifikasi, dan dialog aksi. Konten Home tetap disusun sebagai Server Components; state/interaksi berada di shell dan komponen aksi client.
- `shared/ui/avatar.tsx`: avatar initials dengan ukuran 28px dan 40px.
- `shared/ui/portal-icon.tsx`: ikon SVG Figma dengan ukuran intrinsik terpusat dan tipe nama ikon.
- Memakai ulang `Button`, `Badge`, Geist, warna, spacing, serta token tipografi yang sudah ada.
- Menambah token radius tile/card/hero (16/20/28px), hero text (48/52px), heading section (28/34px), dan logo text (22px), berdasarkan konteks Home.
- Sebanyak 28 SVG asli baru disimpan di `public/portal/`: logo mark, tiga arc dekorasi, status dot, ikon navigasi, quick actions, checklist, dan informasi klinik. Dot badge/stat memakai aset lokal yang sudah ada. Tidak ada URL sementara Figma pada runtime.
- Peta dekoratif mengikuti bentuk jalan dari konteks Figma menggunakan elemen CSS; marker menggunakan SVG asli.
- Desktop memakai sidebar tetap dan header sticky. Mobile memakai menu dialog, hero bertumpuk, quick actions satu kolom, statistik dua kolom, dan card informasi yang tersusun vertikal. Ini adaptasi responsif dari screen desktop, bukan klaim adanya frame mobile Figma.

### Perilaku dan batasan

- View details membuka dialog ringkasan kunjungan; Escape/tombol Close memakai perilaku native dialog.
- Book appointment dan Reschedule membuka informasi kontak klinik untuk menjadwalkan kunjungan. Tidak membuat atau mengubah booking, dan tidak menampilkan konfirmasi palsu.
- Navigasi Appointments, Dental record, dan Health profile sementara membuka ringkasan data Home di dialog, bukan route halaman lengkap. Quick actions memakai dialog yang sama.
- Notifications membuka popover ringkasan kunjungan. Menu mobile dapat dibuka/ditutup dan Home menuju `/`.
- Call the clinic menggunakan `tel:`; Get directions membuka pencarian alamat di Google Maps.
- Settings dan Log out ditampilkan tetapi dinonaktifkan sampai ada flow pengaturan/autentikasi.
- Nama, tanggal, jumlah gigi, catatan dokter, jadwal, dan jam operasional adalah fixture dari Figma. Header sengaja menampilkan tanggal contoh desain, bukan tanggal sistem atau jadwal klinik live. Belum ada integrasi API, autentikasi, penyimpanan profil, atau backend booking.

### Validasi

- Lint terarah pada route dan file modul/shared UI yang berubah: lulus.
- Render development `/`: HTTP 200, tanpa error JavaScript.
- Pemeriksaan visual desktop 1440×900 dan mobile 390×844 dilakukan terhadap referensi. Tidak ada horizontal overflow mobile.
- Seluruh aset gambar dimuat; ukuran rendered aset yang terlihat sesuai dimensi SVG asli (ikon 14/16/18/20/22px, logo mark 32px, dot 6/8px, arc 360/520/700px). Duplikat ikon pada menu mobile yang tertutup memang tersembunyi.
- Menu mobile dan dialog detail kunjungan diperiksa langsung; berhasil dibuka dan ditutup.
- Tidak menjalankan build penuh atau menambah suite pengujian, mengikuti aturan proyek untuk menghindari pemeriksaan berlebihan. Developer dapat menjalankan `bun run build` bila memerlukan verifikasi production.

### Langkah berikutnya

1. Implementasikan screen Booking, Appointments, Dental record, dan Health profile dari Figma; ganti dialog ringkasan sementara dengan navigasi route yang sebenarnya.
2. Hubungkan data pasien, jadwal, notifikasi, dan treatment plan ke sumber data saat backend tersedia.
3. Implementasikan Settings dan autentikasi/logout saat flow-nya ditentukan.

## 2026-11-27 — Slicing Book appointment

Status: alur frontend tiga tahap selesai di `/book-appointment`.

### Referensi dan struktur

- Figma Booking section `15:331`: [Book appointment `15:332`](https://www.figma.com/design/LQcxDkJTTrCfzrRfm62mt3/Dental-Clinic-Patient-Portal-Website-UI-Kit--Community---Copy-?node-id=15-332), Review booking `25:988`, Booking confirmed `25:1168`.
- Satu pengambilan metadata section dan satu konteks desain beserta screenshot untuk masing-masing tahap. Shell, token, avatar, dan aset navigasi yang sudah tersedia dipakai ulang.
- `app/book-appointment/page.tsx` hanya menyusun modul `BookingScreen`.
- `modules/booking/components`: service picker, kalender, time picker, summary bar, review, dan confirmation.
- `modules/booking/data`: layanan, harga/durasi contoh, slot waktu, tanggal acuan, dan formatter tanggal/waktu.
- `modules/booking/hooks/use-booking.ts`: state alur dan pilihan pengguna; `utils/calendar-download.ts`: ekspor kalender.
- Shell portal menerima title/subtitle dan active navigation agar dapat digunakan ulang. Sidebar booking memakai state aktif dan aset ikon Figma yang sesuai.
- Semua aksi `booking` dari Home sekarang menuju `/book-appointment`, menggantikan dialog kontak sementara. Reschedule dan tujuan lain tetap mengikuti implementasi sebelumnya.

### Design system dan aset

- Menambahkan Instrument Serif melalui `next/font/google` dan utility `font-editorial` untuk judul review/confirmation, sesuai Figma. Geist tetap menjadi font utama.
- Menambahkan `shadow-card` sesuai Shadow/SM Figma.
- Komponen shared baru: `Textarea` berlabel dan `Toggle` dengan semantik switch serta aset asli state on/off 40×24px.
- Aset SVG baru untuk layanan, calendar availability dots, pilihan dokter, ikon review/summary, toggle, dan success disimpan di `public/booking/`. Ikon booking aktif berada di `public/portal/`.
- Ukuran intrinsik aset dipertahankan; aset dekoratif dan ikon tidak menggunakan URL Figma sementara saat runtime.
- Desktop 1440px: kolom layanan 320px, kalender 496px termasuk padding, slot waktu dua kolom; breakpoint arbitrary menggunakan rem agar urutannya konsisten dengan breakpoint Tailwind bawaan.
- Mobile: layanan, kalender, slot waktu, dan summary bertumpuk; review/confirmation menyesuaikan satu kolom.

### Perilaku

- Initial state mengikuti Figma: Cleaning & polish, 14 October 2026, 10:30 AM, Any available dentist.
- Layanan memakai radio native. Kalender mendukung perpindahan bulan, kembali ke bulan acuan lewat Today, dan pemilihan tanggal yang tersedia.
- Hari tutup/penuh dan slot tidak tersedia dinonaktifkan. Setelah layanan, tanggal, atau dokter berubah, waktu dikosongkan dan Review booking dinonaktifkan sampai slot dipilih ulang.
- Summary, review, durasi akhir kunjungan, harga estimasi, dan batas pembatalan mengikuti pilihan aktif.
- Back/Edit kembali ke tahap pilihan tanpa membuang pilihan, catatan, atau preferensi reminder.
- Catatan dan switch reminder dapat diubah. Confirm booking membuka confirmation preview dengan data pilihan yang sama.
- View appointment membuka dialog detail yang sesuai pilihan; Add to calendar mengunduh `toothtrackr-preview.ics` dengan waktu Asia/Manila dikonversi ke UTC dan penanda preview.
- Waitlist membuka informasi telepon untuk menghubungi klinik; tidak mengirim permintaan waitlist.

### Batasan

- Ini slicing frontend: tidak ada reservasi, pembayaran, email, atau SMS yang dikirim. Review dan confirmation memuat penanda preview; booking reference memakai awalan `PREVIEW-`.
- Availability, harga, kebijakan, kontak, dan tanggal acuan berasal dari fixture UI kit, bukan data klinik live. Today memakai tanggal acuan desain 2 October 2026. Durasi contoh Something hurts adalah 30 menit dengan harga belum ditentukan.
- Tiga tahap berada dalam satu route dengan state React. Refresh atau meninggalkan route mereset alur; belum ada persistence atau route terpisah untuk tiap tahap.
- Appointment baru tidak ditambahkan ke data Home atau My appointments karena backend belum tersedia.

### Validasi dan pekerjaan berikutnya

- Lint terarah pada file yang berubah: lulus.
- Route merespons HTTP 200; alur select → review → confirmation, catatan, switch reminder, dialog detail, dan download kalender diperiksa tanpa error JavaScript.
- Perubahan layanan/tanggal/waktu diperiksa: waktu harus dipilih ulang, dan detail terbaru muncul pada review.
- Render desktop 1440×900 dan mobile 390×844 diperiksa; mobile tidak mengalami horizontal overflow. Aset yang terlihat dimuat dengan geometri sesuai ukuran asli.
- Tidak menjalankan build penuh atau menambah suite pengujian, sesuai aturan proyek. Untuk pemeriksaan production, developer dapat menjalankan `bun run build`.
- Selanjutnya: implementasikan My appointments dan hubungkan data booking/availability ke API saat backend tersedia; sesuaikan flow konfirmasi dan pengiriman reminder berdasarkan respons server.

## 2026-11-27 — Revisi sticky Step 2 booking

- Panel Step 2 “Pick a date”, termasuk kalender dan pilihan waktu, memakai `xl:sticky xl:top-25` pada layout desktop dua kolom.
- Offset 100px memberi ruang untuk header 72px dan jarak 28px; sticky tetap dibatasi container grid sehingga tidak melewati summary bar.
- Pada mobile panel tetap mengikuti alur scroll satu kolom.
- Perubahan hanya utility Tailwind; class dan struktur parent diperiksa tanpa menjalankan build atau pengujian tambahan.

## 2026-11-27 — Koreksi target sticky sesuai screenshot

- Mengoreksi revisi sebelumnya: panel yang dimaksud adalah pilihan layanan “What do you need?” dan Preferred dentist, bukan kalender Step 2.
- Layout dua kolom kini dimulai pada `md` (768px). Panel layanan sticky dengan offset 100px; kalender dan slot waktu mengikuti scroll halaman.
- Tinggi panel layanan dibatasi viewport dikurangi 124px. Jika layar pendek, isi panel dapat di-scroll agar pilihan dokter tetap terjangkau.
- Layar di bawah 768px tetap menggunakan satu kolom dengan scroll normal. Summary bar tetap berada setelah kedua kolom.
- Perubahan utility Tailwind diperiksa pada struktur komponen; tidak menjalankan build atau pengujian tambahan.

## 2026-11-27 — Persiapan My appointments, menunggu referensi visual

- Struktur section Appointments berhasil diambil: My appointments `26:1176`, Appointment detail `26:1593`, Cancel appointment `26:1850`, dan Reschedule `29:2637`.
- Metadata yang sudah diperoleh disimpan di `.doc/figma/appointments-metadata.xml` untuk dipakai ulang tanpa panggilan MCP tambahan.
- Pengambilan konteks desain dan screenshot ditolak karena limit Figma MCP paket Starter sudah tercapai. Pemeriksaan akun mengonfirmasi paket Starter.
- Browser interaktif juga belum tersedia dalam sesi ini, sehingga alternatif melihat Figma melalui browser belum dapat dilakukan.
- Belum mengubah kode aplikasi atau membuat route My appointments agar tidak menebak desain. Lanjutkan setelah screenshot/desain tersedia atau akses Figma kembali dapat digunakan.

## 2026-11-27 — My appointments dari referensi SVG

Status: halaman daftar selesai di `/my-appointments`; melanjutkan persiapan yang sebelumnya tertahan limit MCP.

### Referensi dan hasil

- Menggunakan file pengguna `/Users/macbook/Downloads/3.1 My appointments.svg` (1440×900), tanpa panggilan Figma MCP tambahan. Salinan referensi disimpan di `.doc/figma/3-1-my-appointments.svg`.
- SVG dirender untuk diperiksa, lalu tampilan dibangun sebagai komponen React/Tailwind, bukan menampilkan seluruh SVG sebagai gambar halaman.
- `modules/appointments`: data kunjungan, filter status, appointment card, mini-calendar, informasi perubahan kunjungan, dialog ringkasan, dan ekspor riwayat.
- `app/my-appointments/page.tsx` tetap tipis dengan menyusun `AppointmentsScreen`.
- Desktop mengikuti padding konten 40px, kolom daftar 740px, aside 332px, gap 24px, heading Instrument Serif, kartu setinggi 102px, dan jarak kelompok 28px. Mobile menyusun kartu dan aside dalam satu kolom.
- Memakai ulang shell portal, font, token warna/radius, Button, dan Badge. Ikon SVG download/clock/dentist/chevron/calendar/policy diekstrak tanpa mengubah path dari referensi dan disimpan di `public/appointments/`; ikon navigasi aktif disimpan di `public/portal/`.
- Sidebar sekarang memiliki link My appointments dengan active state. Aksi `appointments` dari Home menuju route tersebut, menggantikan dialog sementara. Header halaman menyertakan tombol Book appointment sesuai referensi.

### Interaksi dan batasan

- Filter All, Upcoming, Past, Cancelled bekerja dengan jumlah 6/1/4/1 dan mendukung navigasi keyboard pada tab.
- Mini-calendar dapat berpindah bulan dan memfilter berdasarkan tanggal; Show all dates menghapus filter tanggal. Tanggal 2 October dan kunjungan 14 October mengikuti fixture desain, bukan kalender live.
- Judul kartu, chevron, dan View record membuka dialog ringkasan kunjungan terkait. Belum membuat screen detail penuh karena SVG yang diberikan hanya mencakup daftar; tidak mengarang catatan klinis.
- Reschedule memakai dialog kontak klinik yang sudah ada; Book again menuju `/book-appointment`. Tidak melakukan pembatalan atau perubahan jadwal nyata.
- Download history mengunduh seluruh enam kunjungan sebagai `appointment-history-preview.csv`; nilai yang tidak tersedia tetap kosong.
- Lima kartu terlihat pada SVG. Nama/tanggal kunjungan keenam (Check-up & consultation, 7 June 2025) tersedia pada metadata frame yang sudah disimpan sebelumnya; waktu dan dokter tidak tersedia sehingga sengaja tidak diisi.
- Semua data masih fixture frontend. Appointment preview yang dibuat pada flow booking belum disimpan ke daftar ini, dan belum ada API/autentikasi/persistence baru.

### Validasi dan lanjutan

- Lint terarah pada file yang berubah: lulus. Tidak menjalankan build penuh.
- Route HTTP 200; filter status menampilkan 6/1/4/1 kartu sesuai kategori; dialog ringkasan dan download CSV berhasil.
- Render desktop 1440×900 dibandingkan dengan SVG; render mobile 390×844 diperiksa tanpa horizontal overflow atau error JavaScript.
- Semua aset yang terlihat dimuat dengan ukuran rendered sesuai ukuran SVG lokal.
- Selanjutnya: tambahkan referensi screen detail/cancel/reschedule jika ingin slicing layar tersebut, lalu hubungkan daftar dan flow booking ke backend saat tersedia.

## 2026-11-27 — Appointment detail dari referensi SVG

Status: halaman detail selesai. Contoh utama: `/my-appointments/cleaning-oct-2026`.

### Referensi dan hasil

- Sumber visual: `/Users/macbook/Downloads/3.2 Appointment detail.svg` (1440×900). Salinan disimpan di `.doc/figma/3-2-appointment-detail.svg`. Tidak memakai Figma MCP.
- Header jadwal, Visit details, Status timeline, dan Manage this visit disusun sebagai komponen React/Tailwind yang memakai shell dan design system proyek.
- Bagian Before you come di bawah viewport SVG dilengkapi dari metadata frame yang sudah tersimpan, mengikuti pola persiapan kunjungan yang ada.
- Route dinamis `app/my-appointments/[appointment-id]/page.tsx` membaca params secara async sesuai dokumentasi Next.js lokal, menyediakan `generateStaticParams` untuk fixture yang tersedia, dan menangani ID tidak dikenal dengan `notFound()`.
- Komponen terpisah di `modules/appointments/components`: detail screen, visit header, overview, preparation, status, management, calendar button, dan ikon detail.
- Data lengkap untuk Cleaning & polish tersimpan di `data/appointment-detail-data.ts`. Halaman kunjungan lain hanya memakai informasi yang tersedia dari daftar; biaya, durasi, room, timeline, dan informasi dokter tidak diterapkan sembarangan pada kunjungan lain.
- Judul dan chevron kartu My appointments kini menuju route detail. View details di Home juga menuju detail Cleaning & polish. View record untuk kunjungan selesai tetap menggunakan dialog ringkasan yang sudah ada.
- Sebelas aset ikon diekstrak dari SVG tanpa mengubah path dan disimpan di `public/appointment-detail/`; ikon serta badge yang sudah tersedia dipakai ulang.
- Avatar shared mendukung ukuran `lg` 56px untuk dokter. Utilitas kalender dipindah ke `shared/lib/download-calendar.ts` agar booking dan appointment detail berbagi implementasi yang sama.
- Desktop mengikuti header card 158px, date tile 92×100px, kolom utama 712px, aside 360px, serta gap 24px. Mobile memakai date tile yang lebih kecil, tombol bertumpuk, dan label dokter yang tidak menyempitkan nama.

### Perilaku dan batasan

- All appointments kembali ke daftar. Add to calendar mengunduh `.ics` berlabel preview dengan jadwal 10:30–11:15 AM dan zona waktu klinik Asia/Manila.
- Get directions membuka pencarian alamat klinik pada Google Maps.
- Reschedule tetap membuka dialog kontak yang sudah ada. Message the clinic dan Cancel appointment membuka dialog kontak lokal, dengan penjelasan bahwa tidak ada pesan terkirim atau appointment yang diubah.
- Belum mengimplementasikan screen cancel/reschedule penuh tanpa referensi visualnya. Tidak mengarang email klinik atau mengirim pesan lewat layanan lain.
- Status, reference, jadwal, dokter, dan kebijakan adalah fixture desain; tidak ada backend, pengiriman reminder, atau perubahan reservasi nyata.

### Validasi dan lanjutan

- Lint terarah pada file yang berubah: lulus; tidak menjalankan build penuh.
- Detail merespons HTTP 200, dan navigasi daftar → detail berhasil.
- Render desktop 1440×900 dibandingkan dengan SVG; mobile 390×844 diperiksa tanpa horizontal overflow atau error JavaScript.
- Aset yang terlihat dimuat dengan ukuran rendered sesuai ukuran SVG lokal. Download kalender dan buka/tutup dialog Cancel appointment berhasil diperiksa.
- Selanjutnya: gunakan referensi Cancel appointment dan Reschedule untuk mengganti dialog kontak sementara, lalu hubungkan mutasi appointment dengan API bila tersedia.

## 2026-11-27 — Modal Cancel appointment dari SVG

Status: modal cancel sesuai referensi telah menggantikan dialog kontak pembatalan sementara.

### Implementasi

- Referensi: `/Users/macbook/Downloads/3.3 Cancel appointment.svg`, disalin ke `.doc/figma/3-3-cancel-appointment.svg`. Tanpa Figma MCP.
- Komponen terpisah `modules/appointments/components/cancel-appointment-modal.tsx`, dibuka dari Cancel appointment pada halaman detail.
- Desktop: ukuran 520×494px, radius 24px, padding 32px dan bawah 28px, overlay inverse 50%, serta shadow sesuai filter SVG.
- Menambahkan token `danger-subtle` (#FDECEC) dan `shadow-dialog`; menggunakan Button dan PortalButton yang sudah ada.
- Tiga ikon asli calendar/close/reschedule diekstrak dari SVG ke `public/appointment-cancel/`, dengan ukuran native 24/20/18px dan eager loading saat modal dibuka.
- Nama layanan, hari/tanggal, dan waktu dirangkai dari appointment aktif.
- Alasan opsional: Schedule conflict, Feeling unwell, No longer needed, Cost, Other. Schedule conflict dipilih awal sesuai SVG; pilihan dapat diganti atau dilepas.
- Tombol X, Escape, dan Keep appointment menutup modal. Native dialog menangani modal focus dan backdrop.
- Reschedule instead menutup modal cancel dan membuka aksi reschedule yang sudah ada. PortalButton kini menjalankan callback `onClick` pemanggil sebelum aksi portal, serta menghormati `preventDefault()`.
- Mobile membungkus pilihan alasan, menyusun banner reschedule dan tombol aksi agar tetap terbaca, serta membatasi tinggi modal dengan scroll internal bila diperlukan.

### Batasan dan validasi

- Yes, cancel it menyelesaikan preview lokal dan menampilkan feedback bahwa tidak ada appointment klinik yang benar-benar dibatalkan. Tidak mengubah status fixture, mengirim request, atau menyimpan alasan ke server.
- Reschedule masih memakai dialog kontak sampai referensi/alur reschedule diimplementasikan. Message the clinic tetap memakai dialog kontak terpisah.
- Lint terarah lulus. Ukuran desktop terukur 520×494px; mobile 390px menghasilkan modal selebar 358px tanpa overflow horizontal.
- Pilih alasan, Keep appointment, perpindahan ke reschedule, dan konfirmasi preview diperiksa tanpa error JavaScript. Ketiga aset modal dimuat pada ukuran native.
- Tidak menjalankan build penuh atau menambah suite pengujian.

## 2026-11-27 — Reschedule dengan komponen booking reusable

Status: halaman reschedule selesai di `/my-appointments/cleaning-oct-2026/reschedule`.

### Referensi dan reuse

- Referensi pengguna: `/Users/macbook/Downloads/3.4 Reschedule.svg`, disalin ke `.doc/figma/3-4-reschedule.svg`. Tanpa Figma MCP atau aset UI baru.
- Memakai langsung `BookingSelect`, `ServicePicker`, `BookingCalendar`, `TimePicker`, `StepHeading`, summary bar, ikon, dan token booking yang sudah ada. Tidak membuat salinan scheduler untuk reschedule.
- `useBooking` menerima initial values layanan/tanggal/waktu/dokter; pemanggilan booking biasa tetap memakai default sebelumnya.
- `BookingSelect` menerima judul, label CTA, callback submit, disabled state tambahan, dan tanggal booking lama. Default tetap Review booking dan tahap review booking semula.
- `BookingCalendar` menandai booking lama dengan outline serta legenda Current booking ketika dikonfigurasi untuk reschedule. Booking biasa tetap memakai penanda Today. Bulan awal mengikuti tanggal pilihan.
- `PortalShell` menerima `showBookingAction` sehingga reschedule tetap mengaktifkan menu My appointments tanpa menampilkan tombol Book appointment di header, sesuai SVG.
- Konfigurasi service ID tersimpan bersama detail kunjungan agar route tidak menghardcode layanan dalam UI reschedule.

### Alur

- Route dinamis `/my-appointments/[appointment-id]/reschedule` memakai appointment/detail yang tersedia dan menolak ID tidak dikenal atau kunjungan yang bukan upcoming.
- Reschedule dari Home, kartu/list, detail, dan Reschedule instead pada modal cancel sekarang menuju route ini; dialog kontak reschedule sementara dihapus.
- Snapshot awal sesuai SVG: booking lama 14 October 2026 pukul 10:30, pilihan baru 16 October pukul 10:30, Cleaning & polish, Any available dentist. Saran tanggal preview dimulai dua hari setelah booking lama lalu memakai aturan availability fixture.
- Mengubah layanan/tanggal/dokter tetap mengosongkan pilihan waktu. Confirm new time nonaktif sampai waktu dipilih, serta saat pilihan kembali sama dengan booking lama tanpa perubahan layanan/dokter.
- Confirm new time membuka ringkasan preview jadwal lama/baru. Keep editing kembali ke pilihan; Back to appointment menuju detail kunjungan asal.
- Sticky panel layanan mulai `md`, batas tinggi viewport, serta layout mobile mengikuti revisi booking sebelumnya.

### Batasan dan validasi

- Availability, harga, tanggal acuan, dan kandidat jadwal adalah fixture. Konfirmasi tidak mengubah booking klinik, data Home/list/detail, atau mengirim email. Ringkasan menampilkan batasan preview secara eksplisit.
- State hanya tersimpan selama halaman aktif; refresh meninggalkan pilihan baru.
- Lint terarah pada file yang berubah: lulus. Tidak menjalankan build penuh.
- Render desktop 1440×900 dibandingkan dengan SVG; mobile 390×844 tanpa horizontal overflow. Marker booking lama terukur memakai warna border #1C6C66; pilihan baru 16 October aktif.
- Validasi pilihan waktu wajib dan pilihan tidak berubah berhasil. Konfirmasi pada render fresh setelah hydration berhasil tanpa error JavaScript.
- Flow booking asli `/book-appointment` → Review your visit diperiksa dan tetap bekerja setelah penambahan props reusable.

## 2026-11-27 — Dental record

Status: halaman Dental record selesai di `/dental-record`.

### Referensi dan implementasi

- Referensi SVG pengguna `/Users/macbook/Downloads/4.1 Dental record.svg`, disalin ke `.doc/figma/4-1-dental-record.svg`. Menggunakan SVG lokal tanpa Figma MCP.
- Module `modules/dental-record` memiliki data, tooth chart, panel detail, riwayat, ikon, dan screen. Route tetap tipis; memakai Tailwind, token, Button, Badge, dan PortalShell shared.
- Bentuk gigi, ikon cetak/unduh/tip/chevron, dan ikon sidebar aktif diekstrak dari SVG asli.
- Chart 32 gigi dengan enam kategori status, pilihan awal Tooth 36, legenda, dan panel detail yang mengikuti pilihan. Riwayat dan tip Tooth 36 sesuai referensi; gigi lainnya hanya menampilkan status yang tersedia.
- Tab Treatments, X-rays & files, dan Prescriptions mendukung navigasi keyboard. Dua treatment yang tersedia mempunyai modal View berisi informasi dari SVG.
- Sidebar Dental record menjadi link aktif; seluruh action record dari Home kini membuka halaman ini.
- Mobile memakai scroll lokal untuk chart, tab, dan tabel, beserta petunjuk geser chart. Kontainer scroll diposisikan relatif agar konten berposisi absolut tidak memperlebar viewport.
- Print menyembunyikan navigasi, header, CTA, dan dialog. Tampilan cetak mencakup identitas pasien, chart, detail gigi yang dipilih, dan treatment tersedia, terlepas dari tab aktif.
- CTA PDF menjelaskan penggunaan Save as PDF melalui dialog cetak browser dan cakupan preview sebelum melanjutkan.

### Batasan dan validasi

- Frontend fixture tanpa backend rekam medis. Jumlah pada tab mengikuti desain (5/4/1), tetapi SVG hanya menyertakan dua treatment; keterangan preview ditampilkan. File X-ray dan isi resep tidak tersedia dan tidak dikarang.
- Belum tersedia unduhan PDF rekam medis lengkap dari klinik; PDF menggunakan fitur cetak browser untuk konten preview yang tersedia.
- Lint terarah lulus. Render desktop dibandingkan dengan SVG; pilihan gigi, perpindahan tab, modal treatment, dan instruksi PDF bekerja tanpa error JavaScript.
- Render mobile 390×844 setelah perbaikan mempunyai lebar dokumen 390px, tanpa overflow halaman. Navigasi sidebar mobile diperiksa. Tampilan print diperiksa melalui emulasi media cetak.
- Tidak menjalankan build penuh atau menambah suite pengujian. Integrasi backend, file klinis, dan unduhan PDF lengkap menjadi pekerjaan berikutnya saat sumber datanya tersedia.

## 2026-11-27 — Visit summary

Status: Visit summary selesai di `/dental-record/filling-may-2026`.

### Referensi dan implementasi

- Referensi `/Users/macbook/Downloads/4.2 Visit summary.svg` disalin ke `.doc/figma/4-2-visit-summary.svg`; tanpa Figma MCP.
- Memperluas module `dental-record` dengan data kunjungan, konten summary, aside biaya/gambar/next step, dan screen. Route statis tipis untuk satu kunjungan yang referensinya tersedia.
- Memakai ulang PortalShell, Badge, Button, font, token, dan ikon existing. Semua layout menggunakan Tailwind; desktop dua kolom dan mobile satu kolom.
- Konten mengikuti SVG: Composite filling tooth 26, tanggal dan waktu, rincian tindakan/material/anesthetic, catatan Dr. Santos, tiga langkah aftercare, rincian biaya ₱1,800 dengan status Paid.
- View pada treatment Composite filling di Dental record sekarang membuka summary. View record pada kunjungan filling di My appointments dan CTA View visit summary pada detail appointment juga menuju halaman yang sama. Kunjungan lain mempertahankan perilaku sebelumnya.
- Link kembali menuju Dental record dan View appointment menuju booking cleaning yang sudah tersedia.
- Thumbnail Before/After memakai ilustrasi placeholder asli dari SVG dan dapat dibuka dalam dialog; keterangan menjelaskan bahwa foto klinis tidak disertakan.
- `RecordPdfButton` dipakai bersama oleh Dental record dan Visit summary. Download summary membuka instruksi Save as PDF melalui browser print. Download receipt mencetak hanya header identitas kunjungan dan payment breakdown preview, dengan penjelasan bahwa ini bukan receipt resmi.

### Batasan dan validasi

- Data klinis, status pembayaran, dan next appointment adalah fixture dari desain. Tidak mengirim data atau mengubah rekam medis klinik.
- PDF memakai fitur cetak browser; belum terhubung dengan dokumen/receipt resmi klinik. Tidak membuat informasi receipt atau gambar klinis baru.
- Lint terarah lulus. Desktop dibandingkan dengan SVG; mobile 390×844 mempunyai lebar dokumen 390px tanpa overflow halaman.
- Navigasi Dental record → summary, My appointments → summary, dan next appointment diperiksa. Dialog gambar serta instruksi PDF bekerja; emulasi print mempertahankan konten summary, dan receipt preview menyembunyikan konten tindakan.
- Peringatan prerender Next.js pada percobaan route dinamis diselesaikan dengan route statis untuk fixture yang tersedia. Render fresh terakhir tanpa error console maupun JavaScript.
- Tidak menjalankan build penuh atau menambah suite pengujian. Summary kunjungan lain, backend, foto klinis, dan dokumen resmi menunggu sumber data berikutnya.

## 2026-11-27 — Health profile

Status: halaman Health profile selesai di `/health-profile`.

### Referensi dan implementasi

- Referensi SVG pengguna `/Users/macbook/Downloads/5.1 Health profile.svg`, disalin ke `.doc/figma/5-1-health-profile.svg`. Tanpa Figma MCP.
- Module `modules/health-profile` memiliki fixture, ringkasan kesehatan, jawaban per bagian, aside, dialog edit, ikon, dan screen. Route tipis; Tailwind dan token/shared Button/Input/PortalShell tetap digunakan.
- Tampilan mengikuti SVG: header Your health profile, ringkasan alergi Penicillin/kondisi High blood pressure/obat Losartan, General health, Medical conditions, progress 7/11 (64%), emergency contact, dan informasi privasi.
- Ikon edit, shield, arrow, lock, dan sidebar aktif diekstrak langsung dari SVG.
- Sidebar Health profile menjadi link dengan status aktif. Action profile dari Home dan avatar header kini menuju halaman ini. PortalActionsProvider memakai pemetaan route karena seluruh action sudah memiliki halaman.
- Update my answers dan Edit membuka dialog aksesibel untuk bagian yang tersedia; form memakai kontrol berlabel, field wajib, dan validasi browser. Save preview memperbarui jawaban, highlight, dan kontak di halaman; Cancel/Escape membuang draft. Feedback menjelaskan bahwa profil klinik tidak berubah.
- Finish health check membuka review jawaban yang tersedia dengan penjelasan eksplisit bahwa empat pertanyaan tersisa tidak disertakan SVG. Tidak mengarang pertanyaan baru atau menandai progress selesai.
- Desktop memakai dua kolom; ringkasan dan konten bertumpuk pada mobile.

### Batasan dan validasi

- Data, tanggal acuan, progress, dan copy privasi merupakan fixture desain. Belum ada backend, autentikasi, penyimpanan medis, atau penerapan akses klinik.
- Perubahan hanya React state pada halaman aktif; tidak dikirim ke server atau disimpan di browser. Refresh/meninggalkan halaman mengembalikan fixture. Catatan preview ditampilkan pada halaman dan dialog.
- SVG hanya menyertakan General health dan Medical conditions. Bagian lain serta alur empat pertanyaan tersisa menunggu referensi berikutnya; progress tetap 7/11.
- Lint terarah lulus. Render desktop dibandingkan dengan SVG; mobile 390×844 memiliki lebar dokumen 390px tanpa overflow halaman.
- Edit kontak, Save preview, Cancel/discard, reset setelah refresh, dan pembukaan Finish health check diperiksa. Render dan interaksi tanpa error console atau JavaScript.
- Tidak menjalankan build penuh atau menambah suite pengujian.

## 2026-11-27 — Account settings

Status: halaman Account settings selesai di `/settings`.

### Referensi dan implementasi

- Referensi `/Users/macbook/Downloads/5.2 Account settings.svg`, disalin ke `.doc/figma/5-2-account-settings.svg`. Tanpa Figma MCP.
- Module `modules/settings` memisahkan fixture, navigasi section, form personal details, ikon, dan screen; route tetap tipis. Menggunakan Tailwind, token, shared Input/Button/Toggle/PortalShell.
- Settings pada sidebar sekarang berupa link dan memiliki status aktif. Navigasi internal menuju Personal details, Reminders, Sign-in and security, serta Privacy and data; sticky pada desktop dan scroll horizontal lokal pada mobile.
- Form mengikuti field SVG: first/last name, tanggal lahir, sex, email, mobile number, dan home address. Tanggal memakai date picker native sehingga format mengikuti browser.
- Tombol Save changes nonaktif ketika tidak ada perubahan. Perubahan mengaktifkan tombol; submit memakai validasi browser, memperbarui identitas pada kartu personal dan email reminder, serta memberikan feedback preview lokal.
- Change photo membuka pemilih JPG/PNG/WebP sampai 5 MB. Gambar didekode sebelum dipakai sebagai preview; file tidak valid mendapat pesan error. Object URL dibersihkan saat diganti atau halaman ditinggalkan. Tidak ada upload.
- Reminders memakai Toggle shared untuk Email the day before yang awalnya aktif, sesuai SVG. Perubahan menampilkan feedback preview dan tidak mengirim pengaturan ke klinik.
- Ikon navigasi dan field diekstrak dari SVG. Ukuran, jarak form, card, dan layout desktop disesuaikan dengan referensi; mobile bertumpuk satu kolom.

### Batasan dan validasi

- Seluruh perubahan hanya state pada halaman aktif dan reset saat refresh/meninggalkan halaman. Belum ada backend akun, penyimpanan foto, perubahan email terverifikasi, atau pengiriman reminder. Header portal dan data halaman lain tetap memakai fixture masing-masing.
- SVG hanya menyertakan Personal details dan awal Reminders (satu toggle email). Konten lain tidak dikarang; Sign-in and security serta Privacy and data menampilkan penanda bahwa kontrol belum disertakan dalam preview.
- Lint terarah lulus. Desktop dibandingkan dengan SVG dan mobile 390×844 mempunyai lebar dokumen 390px tanpa overflow halaman.
- Save disabled awal, perubahan nama/email, save preview, email reminder mengikuti email yang disimpan, toggle off, preview foto, serta reset saat refresh diperiksa. Navigasi section dan menu Settings mobile bekerja.
- Ketidaksesuaian hydration sementara dari render sidebar lama selama hot reload tidak muncul lagi pada render fresh terakhir; pemeriksaan console dan JavaScript terakhir bersih.
- Tidak menjalankan build penuh atau menambah suite pengujian. Kontrol security/privacy dan reminder tambahan menunggu referensi berikutnya.

## 2026-11-27 — Settings lengkap dan navigasi mengikuti scroll

Status: isi `/settings` disesuaikan dengan referensi tambahan `/Users/macbook/Downloads/Main.svg`, disalin ke `.doc/figma/settings-main.svg`.

### Perubahan

- Placeholder diganti konten lengkap: lima reminder, Password, Two-step sign-in, Google sign-in, Clinic agreement, Download my data, Log out, dan Close my account. Urutan, status awal toggle, copy, ikon, dan jarak mengikuti Main.svg.
- Reminder email/SMS mengikuti detail kontak yang disimpan pada form preview. Seluruh toggle bekerja secara lokal, termasuk two-step sign-in dengan feedback bahwa keamanan akun asli tidak berubah.
- Tombol akun membuka dialog preview yang menjelaskan cakupannya. Request data, logout, dan penutupan akun mempunyai langkah konfirmasi preview; tidak mengirim request, menghubungkan Google, mengganti password, menutup akun, atau menghapus data.
- Isi dokumen clinic agreement tidak disertakan SVG; dialog menampilkan tanggal fixture dan menjelaskan dokumen belum tersedia, tanpa mengarang perjanjian.
- `useSettingsNavigation` mengubah highlight berdasarkan bagian pada titik fokus viewport; mengakomodasi header serta navigasi mobile yang sticky. Update scroll dibatasi requestAnimationFrame dan listener dibersihkan saat unmount.
- Klik navigasi mengatur posisi section pada titik fokus dan memperbarui hash. Pilihan klik dipertahankan jika section pendek mencapai batas scroll; pergerakan scroll berikutnya mengaktifkan kembali penentuan otomatis.
- Perbaikan spesifik: klik Sign-in and security tidak lagi langsung berubah ke Privacy and data akibat tinggi section yang pendek. Highlight mobile otomatis digeser horizontal agar item aktif tetap terlihat, tanpa menggulir halaman secara tidak sengaja.

### Validasi dan batasan

- Lint module Settings lulus. Klik keempat section diperiksa pada desktop 1440px dan mobile 390px: highlight cocok dengan masing-masing tujuan.
- Viewport tinggi 1440×1200: klik Sign-in tetap aktif; scroll manual ke atas mengaktifkan Personal details dan ke bawah mengaktifkan Privacy and data.
- Dialog konfirmasi preview Close account diperiksa; akun dan data tetap tidak berubah. Render/interaksi terakhir tanpa error console/JavaScript; mobile tetap tanpa overflow halaman.
- Seluruh pengaturan tetap fixture/React state lokal dan reset setelah halaman ditinggalkan atau refresh. Belum ada integrasi autentikasi, Google, dokumen perjanjian, export data, atau mutasi akun backend.
- Tidak menjalankan build penuh atau menambah suite pengujian.

## 2026-11-28 — Login, forgot password, dan check your email

Status: slicing auth selesai di `/login`, `/forgot-password`, dan `/check-your-email`.

### Referensi dan implementasi

- Referensi SVG pengguna 0.1 Log in, 0.5 Forgot password, dan 0.6 Check your email disalin ke `.doc/figma/0-1-log-in.svg`, `0-5-forgot-password.svg`, dan `0-6-check-your-email.svg`. Tanpa Figma MCP.
- Module `modules/auth` memiliki shell, ikon, screen, dan context preview. Route tipis berada dalam route group `(auth)`; layout bersama mempertahankan email reset selama perpindahan antarhalaman auth.
- Memakai Tailwind, token, font, logo, Input/Button, ikon lokal dari SVG, card terpusat, lingkaran dekoratif, nomor bantuan, serta footer sesuai referensi. Responsif pada mobile.
- Login sementara: email harus berformat valid dan password minimal 8 karakter. Submit valid langsung mengganti route ke Home `/`, sesuai permintaan pengguna; tidak memeriksa kredensial server. Ada tampilkan/sembunyikan password dan checkbox Keep me logged in.
- Log out di sidebar desktop/mobile dan Settings sekarang membuka `/login`, menggantikan tombol disabled/dialog logout sementara sebelumnya.
- Forgot password menerima email valid lalu menuju Check your email dengan alamat yang dimasukkan. Back to log in kembali ke login. Send again memberikan feedback preview tanpa mengirim email.
- Google sign-in, registrasi, Privacy, dan Terms membuka informasi preview karena referensi/alur backend/dokumen tersebut belum tersedia. Tidak mengarang kebijakan atau membuat integrasi OAuth.

### Batasan dan validasi

- Belum ada autentikasi, session, route guard, penyimpanan kredensial, atau pengiriman email. Semua halaman portal tetap dapat diakses langsung. Checkbox Keep me logged in belum membuat sesi persisten.
- Password tidak disimpan, tidak dicatat, dan tidak dikirim. Email reset hanya context React; kunjungan langsung/refresh Check your email memakai email fixture. Copy demo dan keterangan bahwa email tidak dikirim ditampilkan.
- Lint file terkait lulus. Login kosong/password pendek tertahan validasi, show password bekerja, login valid menuju Home, dan logout sidebar kembali ke login diperiksa.
- Forgot password setelah hydration meneruskan email yang dimasukkan ke Check your email; Send again bekerja. Halaman sebelumnya dapat tetap berada dalam DOM tersembunyi melalui mekanisme navigasi Next.js.
- Render desktop dibandingkan SVG; mobile 390×844 tanpa overflow horizontal. Pemeriksaan console/JavaScript terakhir bersih.
- Tidak menjalankan build penuh atau menambah suite pengujian. Autentikasi/session asli, registrasi, reset password backend, OAuth, serta dokumen legal menunggu implementasi berikutnya.

## 2026-11-28 — Registration: account, agreement, dan health check

Status: alur `/create-account` → `/clinic-agreement` → `/health-check` → Home selesai.

### Referensi dan struktur

- Referensi SVG pengguna 0.2 Create account, 0.3 Clinic agreement, dan 0.4 Health check disalin ke `.doc/figma/0-2-create-account.svg`, `0-3-clinic-agreement.svg`, dan `0-4-health-check.svg`. Tanpa Figma MCP.
- Memperluas module auth dengan data registration, provider draft lokal, shell/stepper, tiga screen, dan kontrol health check reusable. Route tetap tipis dalam group `(auth)`.
- `AuthPageFrame` dipakai bersama oleh login/reset dan registration untuk background, bantuan, footer, serta dialog legal preview. Token, Tailwind, Input/Textarea/Button, logo, dan ikon existing dipakai ulang.
- Create an account pada login sekarang menuju tahap registrasi.

### Perilaku

- Create account memuat nama, tanggal lahir, mobile, email, dan password. Indikator password mengikuti tiga syarat SVG: minimal 8 karakter, satu angka, dan satu simbol. Validasi browser menahan form tidak valid; password hanya state lokal dan dikosongkan sebelum lanjut.
- Clinic agreement menampilkan empat ringkasan dan tiga paragraf lengkap yang tersedia di SVG, termasuk paragraf privasi di dalam area scroll. Copy legal berasal dari referensi, bukan perjanjian baru yang dibuat sendiri.
- Dua checkbox wajib dimulai tidak tercentang agar pengguna memilih sendiri. Agree and continue membutuhkan keduanya serta nama penanda tangan minimal tiga karakter. Reminder opt-in tetap opsional. Tanda tangan visual mengikuti input; tanggal 2 October 2026 adalah fixture desain.
- Download PDF memakai dialog cetak browser/Save as PDF untuk preview agreement; area full agreement dibuka seluruhnya saat print.
- Health check memuat 11 pertanyaan dalam empat kelompok: General health, Medical conditions, Lifestyle, dan Your teeth and gums. Pilihan, bantuan, dan detail kondisional mengikuti SVG.
- Snapshot awal 7/11 terjawab sesuai referensi. Progress, hitungan per bagian, dan sisa pertanyaan mengikuti pilihan. No known allergies/None of these eksklusif terhadap pilihan lain. Jawaban Yes/No bisa dibatalkan kembali; pertanyaan dapat dilewati sesuai petunjuk desain.
- Finish and go to my portal menuju Home, termasuk ketika pengguna melewati pertanyaan. Back mempertahankan draft antarhalaman dalam flow auth. Save and exit menuju login; draft hanya bertahan selama layout auth aktif, tanpa klaim penyimpanan server.
- Sesuai revisi pengguna, aside kanan pada Clinic agreement dan Health check sticky di desktop (`top: 24px`), dengan tinggi maksimum viewport dan scroll internal bila diperlukan; mobile kembali ke layout satu kolom.
- Frame memakai `overflow-clip` agar dekorasi terpotong tanpa membuat scrolling ancestor yang menghalangi sticky.

### Validasi dan batasan

- Lint module auth dan route auth lulus. Password tanpa simbol tertahan, persetujuan wajib menahan CTA, alur tiga tahap menuju Home berjalan tanpa error console/JavaScript.
- Progress awal 7 menjadi 11 setelah menjawab empat pertanyaan tersisa; pemilihan No known allergies menghapus Penicillin sesuai aturan eksklusif.
- Aside kedua halaman diukur tetap pada posisi 24px setelah scroll 500px. Desktop dibandingkan dengan SVG; ketiga halaman pada viewport mobile 390×844 memiliki lebar dokumen 390px tanpa overflow horizontal.
- Ini tetap preview frontend: tidak membuat akun, menyimpan consent/tanda tangan ke klinik, mengubah Health profile portal, mengirim data kesehatan, atau membuat session. Tidak ada localStorage/database. Refresh mengembalikan fixture; draft hilang ketika keluar dari layout auth menuju portal. Login/Google/backend authentication tetap mengikuti batasan sebelumnya.
- Registrasi menggunakan fixture pasien dan contoh jawaban dari desain. Dokumen agreement, opt-in, dan tanggal belum menjadi dokumen hukum yang ditandatangani atau preferensi akun sungguhan.
- Tidak menjalankan build penuh atau menambah suite pengujian. Penyimpanan draft persisten, akun asli, verifikasi email, consent backend, serta sinkronisasi profil menunggu integrasi berikutnya.

## 2026-11-28 — Header registration sticky

- Header atas registration (logo, Preview draft/Save and exit, serta stepper) sekarang sticky di atas viewport dengan background dan z-index agar konten tidak menimpa navigasi.
- Berlaku untuk Create account, Clinic agreement, dan Health check melalui shell reusable. Header login/reset tidak berubah.
- Offset sticky aside kanan disesuaikan menjadi 192px di desktop, di bawah header setinggi 169px; tinggi maksimum tetap mengikuti viewport. Anchor section Health check mendapat scroll margin yang sama agar judul tidak tertutup header.
- Lint file terkait lulus. Pada Clinic agreement dan Health check setelah scroll 600px, header tetap di posisi 0 dan aside di 192px. Mobile 390×844: header tetap di atas dan lebar dokumen 390px tanpa overflow.
- Tidak menjalankan build penuh atau menambah pengujian baru.

## 2026-11-28 — Header registration transparan

- Menghapus border bawah, background, dan backdrop blur dari header registration sesuai revisi screenshot pengguna.
- Header tetap sticky; grafis lingkaran background dari AuthPageFrame terlihat utuh dari atas, tanpa tertutup bidang header.
- Perubahan terbatas pada kelas presentasi shell bersama; offset aside dan perilaku navigasi tidak berubah. Tidak menjalankan build atau pengujian tambahan untuk revisi visual kecil ini.

## 2026-11-28 — Background auth tetap dan header menyatu

- Grafis lingkaran auth dipindahkan ke dua background SVG dengan posisi tetap terhadap viewport (`background-attachment: fixed`), sehingga tidak ikut bergeser saat halaman di-scroll.
- Header registrasi memakai warna dasar dan background yang sama, dengan ukuran/koordinat viewport identik. Konten form tertutup saat melewati header, sementara grafis tetap menyambung dari bagian atas tanpa border bawah atau blur.
- Style background dipakai bersama melalui `auth-background-style.ts`; sticky header dan offset aside tetap dipertahankan.
- Lint file terkait lulus. Tampilan sebelum/sesudah scroll diperiksa; header tetap pada posisi 0, border bawah 0px, dan kedua background tetap fixed. Tidak menjalankan build penuh.

## 2026-11-28 — Modal Notifications

- Referensi pengguna `/Users/macbook/Downloads/1.2 Notifications.svg` disalin ke `.doc/figma/1-2-notifications.svg`. Empat ikon notifikasi diekstrak ke `public/notifications`; tanpa Figma MCP.
- Tombol lonceng pada Home membuka modal sesuai SVG: lebar desktop 420px, dekat tombol lonceng, backdrop redup, dua notifikasi unread, dan footer Reminder settings. Komponen dipasang pada PortalShell sehingga juga tersedia konsisten di halaman portal lain.
- Data dipisahkan ke `modules/portal/data/notifications-data.ts`; UI menggunakan token/Tailwind dan ikon shared. Modal native dialog mendukung focus trap, Escape, klik backdrop, dan pengembalian fokus ke lonceng.
- Mark all as read menghapus status unread dan menonaktifkan tombol setelah semua terbaca. Klik notifikasi menuju appointment, Health profile, visit summary, atau rincian biaya pada visit summary. Reminder settings menuju `/settings#reminders`.
- Anchor `visit-summary-cost` ditambahkan pada card biaya agar notifikasi Receipt ready menuju bagian terkait.
- Status baca hanya state lokal selama PortalShell aktif; data/timestamp tetap fixture. Tidak terhubung dengan backend notifikasi atau sinkronisasi status baca lintas halaman/perangkat.
- Lint terarah lulus. Desktop terukur 420×380px pada posisi sekitar x872/y64, sesuai referensi. Mobile 390px: modal selebar 358px dengan margin 16px dan konten tidak keluar viewport.
- Mark all as read, Escape, fokus kembali ke lonceng, klik luar, dan navigasi appointment diperiksa tanpa error console/JavaScript. Tidak menjalankan build penuh atau menambah suite pengujian.

## 2026-11-28 — Sticky summary pada review booking

- Panel kanan Your visit, informasi batas pembatalan, dan catatan preview pada tahap Review booking kini sticky ketika layout dua kolom aktif (`xl`).
- Offset 100px menjaga jarak dari header portal 72px. Tinggi panel dibatasi viewport dengan scroll internal agar Confirm booking tetap terjangkau pada layar pendek. Mobile tetap mengikuti alur satu kolom.
- Lint file terkait lulus. Render tahap Review booking diperiksa pada desktop: posisi sticky, top 100px, dan overflow internal auto. Tidak menjalankan build penuh.

## 2026-11-28 — Animasi sukses booking

- Indikator sukses pada konfirmasi booking sekarang memakai `BookingSuccessMark`: halo muncul dan mengembang halus, lingkaran memantul ringan, lalu tanda centang tergambar bertahap.
- Animasi berjalan sekali saat komponen muncul, selesai dalam sekitar 800ms. Ukuran, warna token, dan bentuk path centang asli dipertahankan; layout tetap Tailwind.
- Motion CSS disimpan bersama komponen dengan nama selector/keyframe khusus booking. Tidak menambah dependency. CSS biasa dipakai agar kompatibel dengan loader CSS Tailwind proyek.
- `prefers-reduced-motion: reduce` menonaktifkan seluruh animasi dan langsung menampilkan tanda sukses utuh.
- Lint komponen lulus. Render konfirmasi diperiksa: animation name `booking-check-draw` pada mode normal dan `none` pada reduced motion. Tidak menjalankan build penuh.

## 2026-11-28 — Fix instant navigation pada detail appointment

- Menambahkan `loading.tsx` pada segment `/my-appointments/[appointment-id]` agar Next.js otomatis membungkus page yang mengakses `params` dengan Suspense boundary. Tidak menonaktifkan instant navigation atau menghapus generateStaticParams.
- Reschedule mempunyai loading boundary sendiri karena page turunannya memakai pola akses params yang sama.
- Loading screen reusable berada di module appointments, mempertahankan PortalShell dan menampilkan skeleton serta status aksesibel. Animasi skeleton menghormati reduced motion; route files tetap tipis.
- Mengikuti dokumentasi lokal Next.js 16.4.6 untuk loading.js dan instant navigation.
- Lint terarah lulus. Direct load URL yang dilaporkan, navigasi My appointments → detail cleaning, serta detail → reschedule diperiksa tanpa error console/JavaScript. Tidak menjalankan build penuh.

## 2026-11-28 — Rencana implementasi aplikasi berfungsi

- Menulis `.doc/plan.md` berdasarkan UI/modul yang sudah tersedia dan inventaris nama env. Hanya nama variabel/protokol PostgreSQL yang diperiksa; tidak mencetak nilai rahasia atau menghubungi database.
- Rencana berisi 34 milestone terurut dengan checklist, dependensi, scope satu alur per prompt Sol 6 medium, dan kriteria selesai. Semua milestone tetap belum dicentang karena belum diimplementasikan.
- Mencakup PostgreSQL/Prisma, Better Auth, TanStack Query/cache isolation/invalidation, seeder idempotent, Pexels asset seed opsional, serta MODE_DEMO dengan prefill dan workspace terisolasi.
- Alur auth/onboarding, booking transaksional, rekam medis, health/settings, notifikasi, dokumen, serta prasyarat email/SMS/OAuth/storage dipetakan ke milestone terpisah. Dashboard admin/dokter dan payment gateway dinyatakan di luar lingkup portal pasien.
- Dokumentasi resmi TanStack Query, Better Auth, dan Pexels diperiksa untuk acuan rencana. Tidak menginstal dependency, mengubah runtime, menjalankan migration/seeder, atau melakukan build/test aplikasi pada tugas dokumentasi ini.

## 2026-11-28 — M01 selesai: env dan akses database

- M01 ditandai selesai di `.doc/plan.md`; M02 dan milestone berikutnya belum dikerjakan.
- Menambahkan parser Zod untuk DATABASE_URL/DIRECT_URL PostgreSQL, pool, klasifikasi target, flag maintenance/demo, app/auth URL, auth secret opsional, dan Pexels key opsional. Boolean menerima true/false tanpa membedakan kapitalisasi; format lain ditolak. Error hanya menyebut field, tanpa nilai input.
- `.env.example` berisi placeholder, dibolehkan oleh gitignore. File `.env.local` pengguna tidak diubah. Kontrak auth secret disiapkan dan akan diwajibkan saat auth di M02.
- Prisma client, CLI, dan adapter-pg dipin tepat pada 7.10.1; ditambahkan pg, server-only, Zod, @next/env, tsx, dan tipe pg. Next.js tidak di-upgrade. Prisma 8 release candidate tidak dipakai.
- Schema M01 hanya generator/datasource tanpa model domain. Prisma Client berhasil digenerate ke folder ignored `shared/generated/prisma`. Client aplikasi server-only memakai singleton development, pool default 5, serta timeout koneksi/statement terbatas.
- Script `env:check`, `db:generate`, `db:validate`, `db:check`, dan `test:config` tersedia. CLI memuat env memakai @next/env, mengikuti konvensi Next.js.
- `db:check` berhasil ke DB existing melalui transaksi READ ONLY (SELECT 1 dan hitung tabel publik); hasil 0 tabel publik. Tidak menjalankan migration, schema write, seeder, atau request Pexels.
- Guard maintenance menolak target unclassified/production, opt-in yang belum aktif, serta mismatch nama database pada koneksi aplikasi/direct. Prisma config menerapkannya pada command tulis CLI. Default target tetap unclassified dan maintenance disabled; klasifikasi untuk migration M02 harus diverifikasi dahulu.
- Dokumentasi setup, batasan guard, perintah aman, dan prasyarat berikutnya tersedia di `.doc/database-setup.md`, ditautkan dari README.
- Validasi: env existing valid; prisma generate/validate lulus; koneksi read-only berhasil; lima pengujian env/redaction/maintenance lulus; lint dan typecheck file M01 lulus. Import Prisma config dengan simulasi argumen migrate dev menolak target default tanpa menjalankan command database.
- Tidak melakukan build penuh atau perubahan fitur/UI. Perubahan pengguna yang sudah ada di record-history.tsx tidak disentuh.

## 2026-11-28 — M02 selesai: schema identity dan autentikasi

- Menyelesaikan M02 saja; checklist `.doc/plan.md` diperbarui. M03/TanStack Query dan integrasi UI login M09 belum dikerjakan.
- Menambahkan Better Auth dan Prisma adapter versi 1.7.28 yang dipin. Model User/Session/Account/Verification mengikuti core schema library; Clinic/Patient terpisah dengan FK, unique/index, status aktif dan onboarding.
- Database aktif diverifikasi localhost/loopback, koneksi aplikasi/direct konsisten, serta 0 tabel publik sebelum migration. Migration pertama dibuat sebagai SQL terulas, lalu diterapkan tanpa reset/db push atau pembuatan shadow database.
- Menambahkan env auth/target lokal yang belum tersedia, termasuk secret acak berentropi tinggi; credential DB/Pexels serta MODE_DEMO existing tidak diubah atau dicetak. DB_MAINTENANCE_ENABLED tetap false di file, opt-in hanya pada command migration/check yang diperlukan.
- Handler `/api/auth/[...all]` menggunakan Better Auth, trusted origins eksplisit, email/password, cookie HttpOnly/SameSite=Lax/Secure production, session DB tanpa cookie cache, rate limit dasar, dan nextCookies plugin.
- Server-only helpers `requireSession` dan `requirePatient` membedakan session invalid, profil belum tersedia, serta akses pasien/klinik nonaktif. Patient/clinic scope diturunkan dari session; onboarding belum lengkap tidak disamakan dengan session invalid.
- Tidak menambahkan runtime export pada Route Handler karena Cache Components versi Next.js proyek memakai Node.js default dan menolak konfigurasi runtime tersebut. API HTTP berhasil dikompilasi setelah penyesuaian.
- Integration check `test:auth` berhasil: hash password, sign-in valid/password salah, session tanpa cookie/tampered/expired, patient scope, pasien nonaktif, serta revocation setelah signout. Semua data uji sintetis dibersihkan; tidak membuat seed user permanen.
- Pemeriksaan HTTP actual dev server: get-session anonim mengembalikan 200/null dengan Cache-Control no-store; Origin tidak dipercaya ditolak 403.
- Enam pengujian env/guard lulus termasuk auth secret wajib; Prisma generate/validate, lint serta typecheck file server/API terkait lulus. Tidak menjalankan build penuh.
- `.doc/database-setup.md` diperbarui dengan command maintenance/auth checks dan batasan M02. UI tetap preview; provisioning pasien, seeder, route guard portal, reset email dan OAuth mengikuti milestone masing-masing.
- Preferensi pengguna: setiap run implementasi menyertakan saran pesan commit, tanpa melakukan git commit otomatis.
- Saran commit run ini: `feat(auth): add identity schema and server session authorization`.

## 2026-11-28 — M03 selesai: TanStack Query dan kontrak API

- Menambahkan TanStack Query v5 (5.108.4 dipin), QueryClient browser stabil per scope user/session, key factory berscope, cache policy, dan client server per request RSC. Tidak memakai persisted query cache atau singleton server global.
- Root layout memakai auth-aware provider; `/me` di-bootstrap hanya untuk session aktif. Provider shared tetap domain-neutral dan entry client/server auth dipisahkan.
- API `/api/me` memakai session DB dan DTO Zod terbatas; profil dapat null sebelum onboarding. Patient scope berasal dari session, pasien/klinik nonaktif ditolak, token/password tidak dikembalikan. Response private/no-store.
- Menambahkan typed fetcher, kontrak envelope, mapper authorization/validation/internal error, AbortSignal, retry GET terbatas, dan mutation tanpa retry otomatis. 401 membersihkan cache dan memperbarui session tanpa redirect loop.
- `useMe`/query options tersedia. Key mencakup user/session/workspace; workspace masih null hingga M07. Response dari identitas yang berubah tidak diterima pada key session sebelumnya.
- Logout sidebar/mobile dan Settings kini benar-benar memanggil Better Auth dan clear/cancel cache sebelum/sesudah signout, kemudian refresh ke login. Ini bagian minimal M03; login/register UI serta proteksi portal penuh tetap M09/milestone terkait.
- Lifecycle cleanup diperbaiki untuk React Strict Mode: generation guard mencegah cleanup development menghapus query awal yang masih aktif, sambil membersihkan client ketika scope benar-benar berubah/unmount.
- Lima pengujian query/fetcher lulus: fresh cache reuse, client isolation, in-flight cancellation/cache clearing, 401, retry, dan kontrak payload. Integration auth check juga mencakup `/me` anonim/valid/null profile/ownership/inactive profile serta DTO tanpa token/hash; data uji dibersihkan.
- HTTP aktual `/api/me` anonim: 401 UNAUTHENTICATED dengan private/no-store. Browser dengan akun sintetis: satu fetch `/me`, navigasi Home → My appointments tidak menambah fetch, logout mencabut session sehingga `/me` menjadi 401; tanpa page error. Akun browser-check dihapus setelah selesai.
- Lint dan typecheck file terkait lulus. Tidak menjalankan build penuh atau migration/seed baru. Dokumentasi tersedia di `.doc/query-api.md`; checklist M03 selesai, M04 belum dikerjakan.
- Saran commit: `feat(query): add session-scoped caching and me API`.

## 2026-11-28 — M04 selesai: schema scheduling

- Menambahkan Dentist, Service, DentistService eligibility, AvailabilityRule, ScheduleException, Appointment, dan AppointmentEvent. Composite FK memastikan resource appointment berasal dari klinik sama; patient/idempotency key dan reference unik.
- Snapshot appointment mencakup durasi, buffer, nama layanan, price type, estimasi integer minor units/currency, dan interval UTC. Any available dentist tetap membutuhkan alokasi dokter nyata saat disimpan. Clinic mempunyai cancellation notice default 24 jam sesuai desain.
- Menetapkan enum status/event, version untuk optimistic concurrency, timestamp status, dan event sebelum/sesudah; kontrak transaksi create/cancel/reschedule didokumentasikan untuk milestone service berikutnya.
- Migration `20261128020000_scheduling` ditinjau tanpa operasi drop/delete/reset dan diterapkan dengan guard target development. Extension btree_gist, exclusion interval setengah terbuka per dokter, dan CHECK pricing/durasi/buffer/status/availability/event dipasang dalam transaksi SQL.
- Integration check `test:scheduling` lulus: durasi berbeda, overlap, buffer, boundary berurutan, dokter berbeda, cancel melepas slot, key duplikat, satu pemenang pada concurrent booking, serta reschedule gagal yang mempertahankan jadwal dan event lama. Reschedule valid menyimpan keduanya.
- Pemeriksaan tambahan lulus untuk cross-clinic FK, eligibility, snapshot/status/harga invalid, weekday, dan exception. Seluruh record uji sementara dibersihkan; tidak membuat seed showcase atau mengubah UI booking.
- Prisma format/validate/generate, lint dan typecheck script terkait lulus. Tidak menjalankan build penuh. Dokumentasi `.doc/scheduling-schema.md` menjelaskan jaminan DB dan batas tanggung jawab service M14–M18.
- M04 dicentang selesai di plan; M05 belum dikerjakan.
- Saran commit: `feat(scheduling): add booking schema and database overlap protection`.

## 2026-11-28 — M05 selesai: onboarding, agreement, dan kesehatan

- Menambahkan OnboardingDraft, AgreementVersion, AgreementAcceptance, HealthProfile, dan EmergencyContact dengan relasi klinik/pasien serta indeks/unique yang sesuai. Sebelas pertanyaan disimpan sebagai boolean nullable, enum, dan array enum; tidak menyimpan angka completion fixture.
- Migration `20261128030000_onboarding_health` bersifat additive dan diterapkan atomik dengan guard target development. SQL menjaga whitelist draft tanpa password, pilihan eksklusif/unik, skip yang konsisten, submission, satu dokumen aktif, serta immutable published document/signature acceptance.
- Agreement menyimpan versi, hash konten, nama tanda tangan dan acceptedAt server. Acceptance baru tidak menimpa record lama; withdrawal tercatat sekali, dengan re-consent menggunakan record baru bila diperlukan.
- Module onboarding mempunyai kontrak Zod/progress bersama dan helper server-only save/load draft berscope session, active clinic/patient checks, serta optimistic version conflict. Draft dapat disimpan sebelum Patient dibuat dan dimuat kembali setelah login ulang. Belum memasang endpoint/UI finalisasi onboarding.
- Lima unit checks lulus: No/null/NONE, 7/11 sesuai source, 11/11 lengkap, skip terpisah, pilihan kontradiktif/duplikat, dan larangan password/field bebas dalam draft.
- Integration check lulus: resume setelah logout/login, konflik save versi lama, larangan password DB, persist profil tujuh jawaban, skip/submission, isolasi klinik, kontak darurat, signature/document immutability, history dua versi, dan penarikan consent satu arah. Seluruh record uji sintetis dibersihkan.
- Prisma format/generate, typecheck dan lint file terkait lulus. Tidak menjalankan build penuh atau membuat seed permanen. `.doc/onboarding-schema.md` menjelaskan kontrak serta batas tanggung jawab M10–M12/M19/M30.
- M05 dicentang selesai; M06 belum dikerjakan. UI registration dan Health profile masih memakai fixture/context sampai milestone integrasi terkait.
- Saran commit: `feat(onboarding): add persistent drafts and versioned health consent schema`.

## 2026-11-28 — M06 selesai: seeder inti idempotent

- Menambahkan `db:seed` melalui konfigurasi Prisma dan modul seed identity, catalog/jadwal, onboarding, serta booking. Dataset baru berisi 81 record: 1 klinik, 3 user/account/pasien, 2 dokter, 6 layanan, 12 eligibility, 24 aturan jadwal, 2 exception, agreement/health/draft/contact, 6 appointment dan 10 event.
- Credential sintetis di-hash dengan hasher resmi Better Auth. `SEED_DEMO_PASSWORD` bersifat server-only, opsional untuk aplikasi dan wajib untuk seeder. Credential acak ditambahkan ke `.env.local` yang ignored tanpa mencetak nilainya; konfigurasi DB/Pexels existing dipertahankan.
- Stable IDs dan create-only upsert mempertahankan record existing, termasuk timestamp, hash credential dan histori. Konflik identitas/ownership/password membatalkan transaksi tanpa overwrite. Satu transaksi dengan advisory lock melindungi seed konkuren.
- Tanggal appointment dan riwayat relatif terhadap tanggal lokal Asia/Manila pada anchor seed pertama. Anchor tetap pada seed ulang agar booking tidak bergeser; hari Minggu digeser ke Senin. Dataset mencakup confirmed, completed, cancelled, dan no-show.
- Seed dijalankan pada DB development yang lolos guard, tanpa reset/drop/delete. Flag maintenance hanya diaktifkan per-command, bukan disimpan aktif di env. Tidak ada request Pexels atau migration baru.
- Validasi: scoped lint dan TypeScript lulus; `db:seed` berhasil; `test:seed` menjalankan seed dua kali dan memastikan semua 81 record, credential, timestamp, status serta tanggal konsisten. Tidak menjalankan build penuh.
- Panduan credential, perintah, idempotensi dan batasan tersedia di `.doc/seeding.md`. M06 dicentang selesai; berikutnya M07 untuk workspace pengunjung terisolasi dan proteksi template. UI masih memakai fixture sampai milestone integrasi terkait; akun template belum menjadi entry demo publik.
- Saran commit: `feat(seed): add idempotent core demo dataset`.

## 2026-11-28 — M07 selesai: workspace demo terisolasi

- Menambahkan model DemoWorkspace, marker User.isDemo dan Clinic.isDemoTemplate. Migration additive `20261128040000_demo_workspace` diterapkan pada target development yang lolos guard; template M06 existing ditandai tanpa mengubah graph data. Trigger DB memvalidasi principal/session/clinic dan menjaga ownership immutable.
- Service provisioning membuat clone privat dari template DB: clinic, patient Andrea, katalog/jadwal/exception, agreement/health/contact, appointment dan event ber-ID baru. Tidak menyalin account/password seed. Tanggal dipindahkan ke hari lokal pembuatan; transaksi dan advisory lock per owner mencegah provisioning ganda.
- Binding satu principal/satu session dipilih mengikuti unique User–Patient existing. Sesi kedua untuk principal demo sama ditolak; M08 wajib menyediakan principal unik per pengunjung. Principal normal/template tidak dapat membuat workspace melalui service.
- `requirePatient`, `/me`, dan save/load draft memakai guard clinic/workspace. Template ditolak untuk akses pasien, user/session/expiry/mode diperiksa dari server, repository contoh memfilter appointment dengan patient dan clinic sesi. Tidak memakai workspace ID kiriman client sebagai otorisasi.
- Endpoint reset membutuhkan Origin tepercaya, session pemilik dan `{confirm:true}` tanpa field tambahan. Reset atomik hanya mengganti graph milik pemanggil, menghasilkan workspace ID baru, cooldown 60 detik dan mempertahankan expiry awal. Workspace lain/template tetap utuh.
- Masa berlaku maksimal 24 jam dan dibatasi expiry session. Logout melepas binding melalui FK SetNull; akses langsung ditolak. Cleanup internal batch terbatas menghapus workspace expired/logout beserta principal demo terkait. CLI `demo:cleanup` memakai guard maintenance; scheduler production belum dipasang.
- Cache discovery `/me` dipisahkan dari query `me` biasa. Scope fitur belum tersedia sebelum workspace terdeteksi; perubahan workspace membuat client baru serta membatalkan/clear cache lama. Pemeriksaan key memastikan workspace baru tidak menerima data cache resource sebelumnya.
- Validasi: Prisma generate, scoped TypeScript dan lint lulus. Integration `test:demo` lulus untuk dua sesi/resource silang, provisioning konkuren, template, principal normal/sesi kedua, reset dan penolakan Origin/confirmation/scope tambahan, cooldown, mode nonaktif, expiry dan logout cleanup. Data uji sementara dibersihkan. Enam query checks lulus; tidak menjalankan browser atau build penuh.
- Dokumentasi `.doc/demo-workspaces.md` mencatat kontrak/batasan dan integrasi reset cache untuk M08. Checklist M07 selesai. Entry demo, prefill, indikator/tombol reset UI mengikuti M08; halaman fitur masih memakai fixture hingga milestone integrasinya.
- Saran commit: `feat(demo): isolate session workspaces with reset and cleanup`.

## 2026-11-28 — M08 selesai: entry, prefill, dan reset demo

- Root layout mengirim boolean MODE_DEMO aman ke provider. Login/register meminta prefill hanya ketika aktif; initial account/password/signature/health pada mode normal dikosongkan. Tidak menambahkan public env secret.
- Endpoint POST entry membuat principal sintetis unik per pengunjung/kind dengan password HMAC unik dan hash resmi Better Auth. Cookie signed HttpOnly/Lax/Secure production memuat identitas dan expiry saja. Password respons private/no-store tetap di memori form, tidak masuk QueryClient/storage/URL/log. Session existing ditahan tanpa penerbitan credential/session pengganti.
- Admission DB lock/counter membatasi prepare global 120/menit dan kapasitas 500 principal demo. Cleanup diperluas untuk account pending lebih dari 24 jam tanpa resource/session aktif serta counter rate expired; tidak menyentuh principal normal.
- Submit demo memakai sign-in nyata dan endpoint aktivasi yang memeriksa cookie/session/kind. Login mendapat scenario PORTAL Andrea; register mendapat REGISTRATION Alex dengan draft/health kosong dan tanpa appointment/consent. Clone draft memakai email principal baru dan agreement ID hasil clone. Migration additive scenario diterapkan dan Prisma Client digenerate.
- Integrasi login nyata minimal dimajukan dari M09 agar entry demo memakai auth biasa; M09 tetap untuk proteksi portal/API dan identitas shell. Registrasi custom, persist perubahan account/agreement/health dan finalisasi tetap M10–M12. UI consent tidak otomatis disetujui dan menjelaskan bahwa jawaban masih preview lokal.
- Menambahkan indikator demo dan dialog reset dengan batal/konfirmasi/busy/error. Indikator mobile berada dalam alur dokumen agar tidak menutupi field. Reset mempertahankan scenario/expiry, mengganti revision provider agar cache lama dibatalkan/dibersihkan dan workspace ditemukan ulang; navigasi memakai router Next.js.
- Validasi scoped lint dan TypeScript lulus. `test:demo:entry` lulus untuk credential reuse/unik, hash, login salah/valid, isolasi portal/registrasi, reset scenario, cookie/kind/Origin, session normal dan mode nonaktif. Record uji dibersihkan.
- Browser desktop/mobile lulus: prefill email/password dan data registrasi, submit valid ke Home/agreement, workspace berbeda, reset batal/konfirmasi, signature Alex/consent belum dicentang, tanpa overflow horizontal dan page error. Instance Prisma di dev server lama sempat membuat aktivasi 500 setelah generate; restart dev server menyelesaikannya dan skenario browser lulus. Server development kembali berjalan di localhost:3000.
- Tidak menjalankan full build. Perubahan pengguna yang sudah ada pada booking, dental-record, notifications, settings, AGENTS.md dan check-demo.ts dipertahankan. Panduan lengkap ditambahkan di `.doc/demo-workspaces.md`; checklist M08 selesai, selanjutnya M09.
- Saran commit: `feat(demo): add private auth prefill and workspace entry`.

## 2026-11-28 — M09 selesai: login, logout, dan proteksi portal

- Membungkus setiap page portal dengan guard server `PortalPage` di bawah Suspense. Header/session tidak dibaca dari static shell dan tidak dicache global; guard tidak hanya dipasang pada layout yang dapat dipakai ulang. Dynamic params tetap dilindungi loading boundary existing.
- Menambahkan perhitungan tujuan login dari DTO sesi aktual melalui `/api/auth/destination`. Return path hanya menerima route portal yang dikenal; URL luar, protocol-relative, backslash/control, route API/auth dan route asing ditolak. Login searchParams dibaca di bawah Suspense.
- Login valid menuju return path untuk pasien COMPLETED, create-account untuk profil belum tersedia, serta agreement/health untuk onboarding belum selesai. Profile/clinic/workspace nonaktif menuju halaman access-unavailable dengan logout, tanpa redirect loop ke Home. M10–M12 tetap diperlukan untuk persist/finalisasi registration nyata.
- Header shell memakai nama, nomor pasien dan inisial dari `/me` server. Client provider menyembunyikan konten lama saat session berubah/hilang pada history/router cache; timer expiry juga menyembunyikan konten dan refetch session tanpa polling tambahan. Greeting/angka dan isi halaman fitur tetap fixture hingga milestone masing-masing.
- Menambahkan `requirePortalPatient` untuk API data portal berstatus COMPLETED, dipakai repository appointment demo. Helper onboarding tetap `requirePatient`/scope clinic; `/me` dan endpoint tujuan sengaja dapat diakses sebelum onboarding selesai. Route/API tetap melakukan otorisasi sendiri, bukan bergantung pada guard client.
- Logout shared tetap mencabut sesi, cancel/clear cache dan replace/refresh login; ditambahkan guard submit ulang serta akses logout dari layar error/login session existing. Keep me logged in diteruskan ke Better Auth dan diuji cookie browser-session/persisten.
- Auth integration check lulus: hash, login salah/valid, cookie attributes dan remember on/off, profile/session scope, seluruh tujuan onboarding, return URL eksternal, profile nonaktif, session expired, signout serta DTO tanpa token/hash. Pengujian allowlist path/loop juga lulus; record sintetis dibersihkan.
- Browser lulus: anonim ke login, error login invalid, login valid kembali ke Settings, cookie nonpersisten, identitas DB pada shell, detail dinamis, logout dan Back tanpa konten privat, onboarding redirect dan akses profile nonaktif. Tidak ada page error. Lint serta scoped TypeScript lulus; tidak menjalankan build penuh atau migration baru.
- Panduan tersedia di `.doc/auth-access.md`. Checklist M09 selesai; berikutnya M10 — Create account dan draft onboarding.
- Saran commit: `feat(auth): protect portal routes and resolve session destinations`.

## 2026-11-28 — M10 selesai: account dan draft onboarding persisten

- Menambahkan endpoint account signup/profile dan GET draft DTO dengan Origin/session/clinic/workspace guard, input strict, response private/no-store dan tanpa token/password. Signup normal memakai handler resmi Better Auth, lalu transaksi Patient/OnboardingDraft berscope principal; email duplikat ditangani 409.
- Transaksi profile memakai advisory lock user serta expectedVersion; stale tab ditolak tanpa overwrite. Password tidak pernah dimasukkan ke accountData/draft. Jika signup sukses tetapi profile gagal, cookie auth tetap diteruskan agar retry account yang sama bisa melanjutkan setup.
- Kontrak Zod bersama menormalisasi nama/email/mobile (termasuk format PH lokal ke E.164), DOB kalender valid/nonfuture dan kebijakan password signup. Hook Better Auth menerapkan kebijakan pada signup langsung juga. Profile completed tidak dapat diubah melalui endpoint onboarding.
- Sesuai jawaban pengguna, memilih klinik hasil seed untuk normal registration. Menambahkan seed idempotent `seed-registration-clinic` (ToothTrackr Dental Clinic) dengan katalog/jadwal/agreement terpisah agar template demo M07 tidak menjadi data mutable pasien normal. REGISTRATION_CLINIC_ID di env lokal/example menunjuk klinik ini; credential existing dipertahankan. Seed berhasil dijalankan tanpa reset atau migration baru.
- Provider registration memuat account/stage/version lewat TanStack Query berscope sesi/workspace. Form authenticated memuat kembali profile saat refresh/Back/login ulang tanpa password; link resume mengikuti status DB. Demo tetap sign-in/activate principal privat M08, lalu profile input tersimpan melalui service yang sama, bukan kembali ke nilai fixture.
- Catatan tambahan pengguna ditangani: password login kini hanya required/tidak kosong, tanpa minLength/pattern. Placeholder diperbaiki; aturan 8–128 karakter/angka/simbol hanya untuk pembuatan account. Browser membuktikan satu karakter bisa dikirim ke auth dan kosong tetap diblokir.
- Integration `test:registration` lulus: signup normal nyata, duplikasi email, normalisasi, password/DOB/mobile invalid, Origin/extra scope, save/version conflict, satu profile per account, resume logout/login serta recovery setelah auth success/profile conflict. Record pengujian dibersihkan.
- Browser lulus untuk persist nama/mobile demo, refresh/Back/resume, update berikutnya dengan kenaikan versi, tanpa password draft/form authenticated, dan revisi validasi login; tanpa page error. Scoped TypeScript/lint lulus. Tidak menjalankan build penuh.
- Dokumentasi `.doc/registration.md` mencatat kontrak, klinik pilihan, pemulihan dan batasan. Checklist M10 selesai; M11 untuk agreement/acceptance/Save and exit dan M12 untuk health/finalisasi belum dikerjakan.
- Saran commit: `feat(onboarding): persist account registration and resumable drafts`.

## 2026-11-28 — M11 selesai: clinic agreement persisten

- GET/POST agreement memakai session/patient/clinic/workspace guard, Origin untuk write, strict DTO dan private/no-store. Konten penuh, version/hash dan clinic timezone berasal dari agreement published/active DB, menggantikan agreementText fixture pada screen.
- Menambahkan kontrak form/draft/accept bersama. Draft parsial diperbolehkan; signing membutuhkan dua consent wajib dan signature valid. Opt-in reminder terpisah dan false dipertahankan. Input scope/document asing, draft basi dan versi agreement berubah ditolak.
- Write memakai advisory lock user dan row share lock dokumen aktif. Acceptance, status AGREEMENT_ACCEPTED, draft HEALTH dan increment version atomik. Pengiriman concurrent/replay identik menghasilkan satu acceptance/timestamp; perubahan signer/opt-in setelah signed ditolak, tanpa rewrite history. Memakai constraint M05 existing, tanpa migration baru.
- Editor TanStack berscope menyimpan perubahan otomatis setelah 450 ms dengan antrean request serial, status save, flush sebelum Back/Save and exit, serta warning native untuk refresh saat dirty/pending. Konflik/kegagalan menghentikan write sampai reload. Save and exit mempertahankan session lalu menuju login/resume.
- Tanggal hardcoded dihapus. Tanggal draft menggunakan tanggal lokal klinik dari server; signed display menggunakan acceptedAt server dan menjadi read-only. Cache agreement/draft/profile diinvalidasi setelah signing, sebelum health navigation.
- Agreement/health memakai OnboardingPage server di bawah Suspense. Health memerlukan acceptance aktif yang belum withdrawn dan status pasien sesuai, bukan sekadar URL/draft stage. Helper requireAcceptedAgreement disediakan untuk API health M12. Onboarding completed tidak kembali masuk flow ini.
- Integration test agreement lulus: auth/Origin/scope, draft parsial, resume logout/login, consent required, stale draft, dokumen klinik lain, concurrent idempotency, opt-out, timestamp, status/stage, signature immutable dan gate setelah withdrawal. Data sintetis dibersihkan. Read dalam satu transaksi dibuat sequential agar tidak memicu deprecation pg untuk query paralel pada koneksi sama.
- Browser lulus: health gate sebelum consent, konten/date DB, autosave + refresh, Save and exit/resume, Back, acceptance dan signed read-only; tanpa page error. Scoped lint/TypeScript lulus, tanpa full build.
- Dokumentasi `.doc/agreement.md` menjelaskan kontrak, autosave dan batasan. Checklist M11 selesai. M12 berikutnya untuk health answers, Save and exit health dan finalisasi onboarding; flow tersebut masih preview pada run ini.
- Saran commit: `feat(onboarding): persist clinic agreement and signed acceptance`.

## 2026-11-30 — M12 selesai: health check dan finalisasi onboarding

- Menambahkan GET/POST health draft serta GET health-profile berscope session/patient/clinic/workspace, Origin write, strict DTO dan private/no-store. Acceptance aktif wajib sebelum draft/Finish; endpoint profil membutuhkan onboarding COMPLETED.
- Memakai ulang kontrak 11 pertanyaan, eksklusivitas NONE dan progress M05. Adapter UI memetakan Yes/No/label ke nilai nullable/enum; No tidak menjadi unknown. Detail kondisional dibersihkan saat jawaban bukan Yes, dan detail Yes wajib saat Finish. Pertanyaan belum dijawab harus dikonfirmasi skip secara eksplisit; tidak diisi dengan fakta rekaan.
- Draft health autosave serial 450 ms dengan optimistic version, Save and exit/Back menunggu save, serta warning refresh saat belum dikonfirmasi server. Nilai, detail, array pilihan dan skip pulih setelah refresh/login ulang. Konflik tidak menimpa draft baru.
- Finish menggunakan owner lock dan pemeriksaan acceptance/status ulang, share lock dokumen/acceptance, lalu upsert HealthProfile/submittedAt, draft/version dan Patient.COMPLETED dalam satu transaksi. Replay identik tidak menambah submission; endpoint onboarding tidak bisa mengedit profil completed dengan payload lain.
- Query session/profile/health/Home diinvalidasi sebelum Home navigation. Halaman Health profile menampilkan seluruh 11 jawaban, detail/highlight, progress/date dan kontak DB aktual, tanpa placeholder nama/kontak medis. Readback hasil onboarding selesai; edit/audit/emergency contact penuh mengikuti M19.
- Integration test health lulus: gate, Origin/scope, resume login, false/null, exclusive choice, conditional clearing, stale version, skip, concurrent/idempotent Finish dan pembacaan profil sesi sendiri. Record sementara dibersihkan.
- Browser lulus pada localhost:3000 yang dijalankan pengguna: partial save/exit/resume, refresh jawaban/skip, Finish ke Home, tujuh jawaban/empat skip terbaca pada Health profile setelah refresh, tanpa page error/overflow mobile. Tidak membuat atau merestart server; pengguna mengaktifkannya setelah pemeriksaan awal tidak merespons.
- Dev server sempat melewatkan route baru (404 dan belum muncul pada generated route types). Edit ulang file membuat endpoint terdeteksi tanpa restart, lalu skenario browser lulus. Friksi framework dicatat untuk draft feedback sesuai AGENTS.md.
- Scoped lint dan TypeScript lulus; tidak menjalankan full build atau migration baru. Dokumentasi `.doc/health-onboarding.md`; checklist M12 selesai. Berikutnya M13 — Forgot/reset password dan email adapter.
- Saran commit: `feat(onboarding): persist health check and complete patient onboarding`.

## 2026-11-30 — M14 selesai: catalog dan availability API (M13 ditunda)

- Mengikuti permintaan pengguna untuk melewati M13 sementara dan langsung mengerjakan M14. Plan menandai M13 tetap belum selesai, bukan menghapus scope reset/email.
- Menambahkan catalog/availability GET API dengan requirePortalPatient, clinic/workspace dari session, DTO Zod strict dan private/no-store. Layanan/dokter aktif serta eligibility dari DB; input scope asing ditolak. Horizon 120 hari dan today mengikuti timezone klinik.
- Engine slot memadukan aturan weekday, AVAILABLE tambahan dan prioritas BLOCKED clinic/dentist, durasi/buffer, serta blocked intervals appointment non-CANCELLED. Coverage kerja adjacent/overlap bisa digabung tanpa melintasi jeda, memakai overlap half-open dan menolak elapsed times.
- Any available dentist berarti union slot yang memiliki dokter eligible tersedia; response menyertakan UTC start/end serta dentistIds berurutan stabil tanpa alokasi/reservasi. Konversi Intl mendukung offset/DST, menolak nonexistent wall times dan memilih occurrence valid pertama untuk label ambigu.
- Select booking aktif memakai TanStack catalog dan availability key per sesi/workspace/clinic/filter, cancellation signal, loading/empty/error, serta pemilihan waktu kosong awal. Service/date/dentist berubah menghapus waktu; respons baru memeriksa pilihan yang masih valid. Kalender memakai tanggal/rentang aktual dan tidak memberi indikator slot-open fixture pada tanggal yang belum diperiksa.
- Picker/calendar tetap reusable untuk reschedule preview. Review memakai email sesi/saved contact menggantikan detail kontak fixture; Confirm/create booking tetap preview sampai M15. Menambah jarak bawah Select supaya tombol Review tidak tertutup indikator demo.
- Empat unit checks lulus untuk durasi/buffer, appointment overlap/adjacency, coverage/jeda, exception/Any, elapsed time serta timezone/DST. DB/API/browser pada server pengguna lulus untuk scope, appointment block/cancel release, dokter vs Any, closure, perubahan filter/pilihan waktu, empty slots dan mobile overflow. Data workspace pengujian dibersihkan.
- Scoped TypeScript/lint serta diff check lulus. Tidak menjalankan build penuh, migration/seed atau membuat/merestart server. Tidak ada friksi Next.js baru untuk dilaporkan pada run ini.
- Dokumentasi `.doc/booking-availability.md`; M14 dicentang selesai. Berikutnya M15 — Create booking transaksional. M13 tetap ditunda.
- Saran commit: `feat(booking): load scoped catalog and live availability`.

## 2026-11-30 — M15 selesai: create booking transaksional

- Menambahkan POST create dengan auth pasien COMPLETED, Origin, clinic/workspace scope server, input strict dan private/no-store. Quote client hanya untuk mendeteksi perubahan harga/durasi; snapshot durasi/buffer/harga/currency selalu dari service DB aktif. Slot UTC, horizon, eligibility dan availability dihitung ulang di transaksi.
- Memakai owner lock yang konsisten dengan reset workspace dan mutex clinic untuk serialisasi create antar pasien. Row share locks menjaga resource yang dipakai; exclusion M04 tetap pengaman interval. Repository availability M14 dipakai ulang dengan query sequential dalam transaksi koneksi tunggal.
- Menyimpan Appointment CONFIRMED dan event CREATED atomik, actor dari session, reference TT-UUID dan requestHash. Patient/key sama + payload sama mengembalikan record existing, payload berbeda 409. Any mendapat alokasi dokter eligible tersedia yang stabil; preferred doctor tetap dibatasi.
- Review memakai mutation tanpa automatic retry, key/payload stabil dan in-flight promise untuk double-click. Respons network/5xx yang tidak pasti mengunci edit dan menyediakan retry request identik; error definitif melepaskan edit, conflict memperbarui availability. Query availability/appointments/Home/session diinvalidasi setelah sukses.
- Confirmation dan View appointment dialog memakai receipt DB actual: nama pasien/dokter, id/ref, tanggal UTC yang diformat di timezone clinic, notes, harga snapshot serta status. Kalender memakai UTC start/end dan UID appointment, tanpa reference preview. Reminder preferences tersimpan tetapi email/SMS/pembayaran tidak dikirim/dibuat.
- Integration check lulus: auth/scope/Origin, snapshot/buffer, satu event, concurrent idempotent double-submit, payload/key mismatch, conflict dokter, Any fallback, satu pemenang race dokter sama, stale quote dan replay setelah perubahan harga. Clinic/resource/pasien sintetis dibersihkan.
- Browser localhost:3000 pengguna lulus untuk Confirm nyata, double-click, simulasi respons putus setelah commit, retry dengan key sama/satu record/event, receipt/detail dan export kalender UTC, tanpa page error/mobile overflow. Percobaan browser awal mendapat 500; run ulang setelah edit route lulus, penyebab awal tidak ditetapkan. Diagnostik sementara dihapus dan workspace percobaan yang terputus dibersihkan.
- Scoped lint/TypeScript/diff check lulus. Tidak menjalankan full build, migration, seed ulang, atau membuat/merestart server. Dokumentasi `.doc/booking-create.md`; M15 selesai, M13 tetap ditunda. Berikutnya M16 untuk list/detail DB; list/detail/Home yang lama masih fixture sesuai milestone terkait.
- Saran commit: `feat(booking): create appointments atomically with idempotency`.

## 2026-11-30 — M16 selesai: list/detail appointment dan export DB

- Menambahkan GET list/detail/export berscope requirePortalPatient, strict input dan private/no-store. Detail own-record dan foreign/missing ID sama-sama memerlukan scope pasien; foreign/missing menghasilkan 404 identik tanpa membocorkan eksistensi record lain.
- List memakai count/filter/date timezone clinic, stable order dan pagination default 10/max 50 dengan clamp halaman. All menampilkan upcoming ascending lalu history descending, ID tie-breaker. Past mencakup completed/no-show/elapsed confirmed tanpa mengubah status tersimpan; No-show ditampilkan eksplisit.
- Read list/detail memakai RepeatableRead dan query sequential. Summary tidak membawa notes atau metadata pasien penuh; shared mapper receipt M15 dipisah untuk dipakai create dan detail. Refactor menghilangkan warning pg dari query relasi paralel pada satu koneksi transaksi.
- List client menggunakan TanStack key per pasien/session/workspace/filter/page, empty/loading/error, date/calendar dan count aktual. Sidebar upcoming badge menggantikan angka fixture dengan cache query list default yang sama.
- Detail route menghapus generateStaticParams fixture dan lookup ID statis, memakai server scope check + notFound di bawah Suspense/loading. Detail client menampilkan snapshot booking, server asOf, notes/reminder/cutoff dan event history DB; tidak menampilkan timeline pengiriman pesan palsu.
- Confirmation M15 kini menuju ID DB actual dan dapat direfresh. Tidak memasang preview cancel/reschedule/clinical-record pada record DB; M17/M18 akan menambahkan mutasi nyata. Generic Home appointment/reschedule CTA menuju list own-record, bukan ID fixture lama; aggregate Home tetap M31.
- CSV menggunakan filter/date dan scope server, seluruh hasil sampai 10000 (lebih besar ditolak 413), quoted escaping, formula protection, UTF-8 dan tanpa notes/pasien lain. Calendar detail memakai UTC/UID record aktual dari DTO terotorisasi.
- Integration check lulus untuk scope/status/count/no-show, stable pagination, booking baru, clinic-date, foreign/missing 404, limits, CSV formula dan isolasi export dua workspace. Data uji sintetis dibersihkan. Browser lulus untuk create → detail/refresh/calendar, 11 record/two pages, filter/status, CSV, date empty/reset, mobile dan foreign 404; tanpa page error.
- Scoped lint/TypeScript/diff check lulus. Tidak menjalankan full build, migration/seed, atau membuat/merestart server. Tidak ada kandidat feedback Next.js baru; selector test hanya perlu dibatasi ke DOM main aktif.
- Dokumentasi `.doc/appointments.md`; checklist M16 selesai. Berikutnya M17 — Cancel appointment. M13 tetap ditunda.
- Saran commit: `feat(appointments): load scoped history details and exports`.

## 2026-11-30 — M17 selesai: cancel appointment persisten

- Menambahkan POST cancel berscope pasien/clinic/workspace, Origin check, input strict dan private/no-store. Foreign/missing ID mendapat 404 identik. Reason opsional berasal dari pilihan modal; cancelledAt disimpan UTC, deadline ditampilkan dalam timezone clinic.
- Transaksi mengikuti urutan lock user → clinic → appointment yang konsisten dengan create/reset. Validasi status CONFIRMED, expectedVersion, waktu mulai serta cancellationNoticeMinutes aktual; tepat pada/setelah cutoff ditolak. Status, reason, timestamp, version dan lifecycle event CANCELLED ditulis atomik, tanpa mengubah snapshot tanggal/harga/reference booking.
- Key/hash request pada event menyediakan replay idempotent tanpa migration. Request identik mengembalikan hasil existing meskipun policy/cutoff berubah; payload berbeda atau request baru terhadap record cancelled ditolak. Pembatalan melepaskan blocked interval lewat exclusion predicate database yang sudah ada.
- Modal reusable mendukung pending/error, alasan opsional tanpa preselect, dan retry network/5xx dengan key/body tetap. In-flight guard mencegah double-submit. UI tidak mengganti status sebelum sukses; detail cache diperbarui dan query lain diinvalidasi termasuk list/count/availability serta aggregate yang memakai query. Banner cancellation timestamp, reason dan history bertahan setelah refresh.
- Integration check `DB_MAINTENANCE_ENABLED=true bun run test:appointments:cancel` lulus: auth/Origin/scope/input, stale version, concurrent retry/satu event, timestamp/reason/version, slot tersedia kembali, readback list/detail, terminal statuses, cutoff dan replay setelah perubahan policy. Workspace/user sintetis dibersihkan.
- Browser localhost:3000 pengguna lulus untuk Keep appointment tanpa mutasi, modal mobile tanpa overflow, optional reason, simulasi respons terputus setelah commit, retry identik/satu event, acknowledgement dan refresh. Percobaan browser awal timeout saat membuka halaman/modal; run ulang lulus tanpa perubahan kode aplikasi dan penyebab timeout tidak ditetapkan.
- Scoped TypeScript, lint dan diff check lulus. Tidak menjalankan full build, migration/seed atau membuat/merestart server. Tidak ada kandidat feedback Next.js baru yang terverifikasi.
- Dokumentasi `.doc/appointment-cancel.md`; M17 dicentang selesai. M13 tetap ditunda; reschedule aktual berikutnya M18. Aggregate Home masih M31; email/SMS/pembayaran tidak dikirim/diproses.
- Saran commit: `feat(appointments): persist cancellation with cutoff and idempotency`.

## 2026-11-30 — M18 selesai: reschedule transaksional

- Mengganti route/screen preview reschedule dengan appointment DB terotorisasi, Suspense params/session dan ownership server. Detail aktual mempunyai link reschedule; terminal/cutoff/service nonaktif menampilkan unavailable dengan arahan menghubungi clinic.
- Memakai ulang useLiveBooking, BookingSelect, ServicePicker, BookingCalendar dan TimePicker. Layanan asal saja; nama/harga/currency/durasi/buffer/reference/notes/reminder mempertahankan snapshot booking. Dokter eligible aktif dapat diganti, termasuk Any dengan alokasi stabil. Tidak menerima perubahan layanan dari client.
- Endpoint availability khusus memverifikasi own appointment sebelum mengecualikannya dari interval; availability booking umum tetap memasukkan semua record. Query key menyertakan appointmentId agar cache create/reschedule tidak tercampur. Availability memakai durasi/buffer snapshot asal, bukan service catalog yang mungkin berubah.
- POST memeriksa sesi/scope/Origin, strict payload, version, status CONFIRMED, cutoff clinic aktual, future/horizon dan slot/eligibility di dalam transaksi. Lock user → clinic → appointment konsisten dengan create/cancel/reset. Update interval/dokter/version serta event RESCHEDULED atomik; konflik tidak menghapus atau mengganti jadwal lama. Exclusion DB tetap pengaman terakhir.
- Key/hash event memberikan retry identik tanpa event ganda dan menolak key sama/payload berbeda. UI memakai in-flight guard, pending/error, refresh untuk stale detail serta request tetap saat network/5xx. Status/jadwal baru tampil setelah server mengonfirmasi; detail cache diperbarui dan query list/count/availability/aggregate diinvalidasi.
- Integration `DB_MAINTENANCE_ENABLED=true bun run test:appointments:reschedule` lulus: scoped exclusion/ownership, auth/Origin/input, stale/unchanged/status/cutoff, concurrent retry/satu event, snapshot/readback, pelepasan slot lama/blok slot baru serta race dua mutasi dengan jadwal pihak kalah tetap utuh. Workspace/user sintetis dibersihkan.
- Browser localhost:3000 pengguna lulus untuk link detail aktual, picker reusable, simulasi respons terputus setelah commit, retry identik/satu event, acknowledgement, detail/refresh jadwal baru serta mobile tanpa overflow/page error. TypeScript dan lint lulus; tidak menjalankan full build, migration/seed atau membuat/merestart server.
- Tidak ada kandidat feedback Next.js baru yang terverifikasi. Dokumentasi `.doc/appointment-reschedule.md`; checklist M18 selesai. M13 tetap ditunda; aggregate Home masih M31, pengiriman email/SMS/pembayaran tidak dilakukan. Berikutnya M19 — Health profile dan emergency contact.
- Saran commit: `feat(appointments): reschedule visits atomically with live availability`.

## 2026-11-30 — M19 selesai: health profile dan emergency contact

- Menghubungkan Edit/Update/Finish health check dan contact ke PATCH berscope pasien COMPLETED, Origin check, strict input dan private/no-store. GET jawaban/contact kini satu snapshot RepeatableRead. Identity scope tambahan ditolak; data pasien lain tidak dapat dipilih lewat body/query.
- Form HealthAnswerFields dipakai bersama dengan onboarding Health check. Kontrak validasi finish yang sama mengharuskan jawab/skip eksplisit, NONE eksklusif dan detail surgery/medication ketika Yes. Pembersihan detail lama mengikuti cleanHealthAnswers; data null/skipped tidak ditafsirkan sebagai No. Awalnya check menemukan payload incomplete melanggar submission constraint DB; validasi shared finish sekarang menolaknya sebelum write.
- Progress/overview/highlight/last updated/contact dan semua kelompok jawaban memakai data DB, count dari kontrak pertanyaan serta timezone clinic. Aside progress/contact sticky ketika menjadi kolom kanan. Tidak memakai completion 7/11 fixture pada UI aktif.
- Menambahkan migration additive HealthProfileChange dengan patient/clinic FK, version/key unique, actor, waktu dan changedFields. Audit tidak menyimpan salinan nilai medis/contact. Jawaban/contact/version/audit atomik dengan owner lock yang konsisten dengan reset serta validasi resource ulang; submittedAt/onboardingStatus dipertahankan. Demo cleanup menghapus audit sebelum patient graph.
- Retry key/payload sama tidak menggandakan audit; payload berbeda ditolak. Optimistic version melindungi edit antar tab. Dialog membekukan version awal agar refetch tidak memberi draft lama version baru; pending/error/reload, retry request sama saat network/5xx dan in-flight guard. Cache profil diperbarui setelah acknowledgement lalu query terkait diinvalidasi.
- `DB_MAINTENANCE_ENABLED=true bun run test:health:profile` lulus untuk auth/Origin/input, shared validation/progress, detail cleanup, persist/readback, audit/retry, stale/race edits, contact removal dan isolasi dua pasien. Workspace/user sintetis dibersihkan.
- Browser awal mendapat 500 karena singleton Prisma development menyimpan client sebelum model audit ditambahkan. Guard model hasil generate pada cache memperbarui client yang tidak mendukung model baru; browser ulang lulus tanpa restart. Diagnostik sementara dihapus. Browser memverifikasi editor bersama, highlight/progress, lost-response retry/satu audit, contact save/refresh/removal, Cancel tanpa mutasi dan modal mobile tanpa overflow/page error.
- Migration development diterapkan dengan guard maintenance dan client di-generate. TypeScript/lint/diff check lulus; tidak menjalankan full build, seed ulang atau membuat/merestart server. Tidak ada kandidat feedback Next.js baru yang terverifikasi; masalah cache client merupakan integrasi singleton Prisma.
- Dokumentasi `.doc/health-profile.md`; checklist M19 selesai. Berikutnya M20 — Schema dan seeder klinis. M13 tetap ditunda; aggregate Home masih M31.
- Saran commit: `feat(health-profile): persist answers and emergency contact with audit`.

## 2026-11-30 — M20 selesai: schema dan seeder klinis

- Menambahkan VisitSummary, ToothRecord/History, ClinicalTreatment, Prescription, MedicalFile metadata, ClinicalPayment/Receipt dan ClinicalAudit. Composite FK mempertahankan ownership patient/clinic di appointment → visit → child serta tooth → history/treatment; FDI valid dan unik per pasien. Tidak menambahkan patient mutation endpoint untuk catatan dokter/financial data.
- Menyimpan source, consentSource/consentVersion, author snapshot, version dan audit pointer visit/version. Seed memakai provenance DEMO_FIXTURE; signature onboarding yang tanggalnya setelah kunjungan historis tidak dipalsukan menjadi consent tindakan. Prescription layout menyatakan tidak valid untuk dispensing dan tidak meresepkan obat; file metadata-only tanpa public URL/bytes/download palsu.
- Constraint row memeriksa quantity/amount/currency, payment status/timestamp serta metadata privat. Deferred checks menjaga completed appointment, treatment total = visit total, currency/settled total, receipt hanya settled dengan jumlah sama, dan audit versi. Follow-up constraint metadata secara eksplisit menolak byteSize/checksum NULL saat storageKey terisi.
- Core seed kini menambahkan 32 gigi (25 healthy, 3 filling, 2 watch, 2 missing), dua completed visits, 7 history observations, 4 item biaya, 4 file metadata dan 1 sample prescription. Filling PHP 1,800 settled + receipt; cleaning/examination PHP 2,000 pending tanpa receipt. Restorasi baseline dibedakan dari tindakan visit filling.
- Seeder klinis deterministik, transaksi dan preserve existing; script guarded `db:seed:clinical` tersedia, core seed tetap satu entry point. Demo clone remap seluruh clinical graph dan tanggal sesuai appointment, hanya mengambil sumber sintetis. Reset/cleanup menghapus graph klinis terlebih dahulu dan tidak menyentuh workspace/template lain.
- Menerapkan dua migration additive development dan generate Prisma client. `test:seed` lulus untuk dua run yang mempertahankan seluruh 136 records/timestamps/credential hashes. `test:clinical` lulus untuk FDI/status/relations/audit/totals/provenance, negative constraints (foreign/invalid FDI/partial storage/totals/pending receipt), clone/reset isolation serta cleanup dua workspace sintetis.
- TypeScript, scoped lint dan diff check lulus. Tidak menjalankan full build, browser UI atau membuat/merestart server; perubahan milestone ini hanya schema/seed/demo graph. Tidak ada kandidat feedback Next.js baru.
- Dokumentasi `.doc/clinical-seed.md`; checklist M20 selesai. UI dental record/summary masih preview sampai M21/M22, file storage M23. Berikutnya M21 — Dental record dan tooth chart. M13 tetap ditunda.
- Saran commit: `feat(clinical): add scoped records and idempotent synthetic seed`.

## 2026-11-30 — Perbaikan navigasi portal dan skeleton sebelum M21

- Memindahkan route portal ke grup `(portal)` dengan URL tetap dan layout PortalFrame persisten. Sidebar/header/mobile menu/notifications/action provider dimiliki layout; PortalShell screen hanya mengirim metadata dan merender konten. Active route mengikuti pathname sehingga highlight/header segera sesuai tujuan.
- Mengganti Checking portal access/session dengan skeleton area konten. Loading awal appointment/profile/catalog memakai skeleton yang sesuai, availability booking skeleton slot lokal. Reduced motion dihormati dan status loading tersedia untuk screen reader; error/empty state tetap dibedakan.
- Shell memakai cache query bootstrap identity yang sama. Per-page getMe/onboarding, session mismatch/expiry, server detail ownership dan auth/scope setiap API dipertahankan. Tidak mengandalkan layout sebagai satu-satunya authorization; logout/session/workspace change tetap membuang scope cache lama.
- Browser localhost:3000 pengguna lulus untuk DOM sidebar/header persisten lintas navigasi, delayed-profile skeleton, active navigation, cached return tanpa repeat profile fetch, booking/detail, mobile menu tanpa overflow, logout/private revisit redirect login tanpa appointment reference. Bootstrap awal dapat mengganti cache scope; selector pengujian menunggu bootstrap dan memperhitungkan badge pada link.
- SSR sempat menerima newly added client export sebagai undefined sementara halaman client bisa tampil. Pemisahan frame/identity context ke modul baru memulihkan SSR tanpa restart; root cause internal belum ditetapkan. Draft feedback Next.js disiapkan sesuai AGENTS, tidak dikirim otomatis.
- next typegen, TypeScript, scoped lint dan diff check lulus. Tidak menjalankan full build/migration/seed atau membuat/merestart server. Workspace/user sintetis pengujian dibersihkan.
- Dokumentasi `.doc/portal-navigation.md`. Perbaikan ini mendahului M21; checklist milestone fungsional tidak dimajukan. M13 tetap ditunda.
- Saran commit: `fix(portal): preserve navigation shell and add content skeletons`.

## 2026-11-30 — Fix URL hook pada dynamic portal route

- Memperbaiki Blocking Route pada detail appointment: usePathname di PortalFrame/PortalShell sebelumnya berada di luar Suspense. Dokumentasi usePathname dari Next.js terpasang menjelaskan kebutuhan boundary pada dynamic params yang belum diketahui saat prerender.
- Mengisolasi satu-satunya usePathname ke PortalRouteObserver di dalam Suspense fallback null. Observer mengirim pathname ke context/state frame; PortalFrame dan PortalShell tidak lagi membaca URL runtime secara langsung. Sidebar/header serta konten tetap di luar boundary observer sehingga tidak diganti fallback ketika pathname menunggu runtime.
- TypeScript, scoped lint dan diff check lulus. Browser localhost:3000 pengguna lulus untuk shell DOM persisten, delayed-content skeleton, active navigation, cached return, booking/detail, mobile navigation serta logout/private revisit. Tidak menjalankan full build atau membuat/merestart server; workspace sintetis dibersihkan.
- Tidak ada kandidat feedback framework baru: perilaku ini sesuai dokumentasi; boundary yang kurang telah diperbaiki. M21 masih milestone berikutnya, M13 tetap ditunda.
- Saran commit: `fix(portal): isolate runtime pathname behind suspense`.

## 2026-11-30 — M21 selesai: Dental record dan tooth chart DB

- Menghubungkan overview/chart/legend/count, selected tooth/note/history, treatment list, pagination serta tab files/prescriptions ke graph klinis M20. Menghapus fixture aktif tanggal/nama/status-count/treatment dan riwayat khusus tooth 36; tampilan synthetic diberi penanda jelas.
- Menambahkan API overview/history/tooth dan file/prescription metadata dengan requirePortalPatient, patient/clinic/workspace dari sesi, strict query, pagination terbatas/stable serta RepeatableRead private/no-store. Foreign/missing file/Rx mendapat 404 identik. DTO tidak menyertakan storage key/checksum atau URL publik.
- Semua 32 posisi FDI tetap terlihat; yang tidak ada di DB berstatus null/Not recorded, bukan healthy. Status-count dan tab-count aktual; tooth/history kosong serta seluruh record kosong mempunyai empty state yang eksplisit. Visit date/author snapshot/timezone berasal dari DB.
- TanStack key per scope/patient/tab/page/tooth, signal cancellation, skeleton/loading/error/retry serta cache 60 detik. Tab keyboard navigation dipertahankan, perpindahan tab/tooth mereset pagination. Treatment detail/modal, file metadata dan Rx instructions memakai record yang sama; tidak membuka summary fixture dari ID DB.
- Print current view tetap tersedia. Full-record PDF mengikuti M24 dan actual file storage/download M23; metadata-only tidak ditawarkan sebagai unduhan tersedia. Visit summary DB akan dihubungkan M22; Home aggregate tetap M31.
- `test:dental:record` lulus: chart/count/status, selected tooth/history, pagination unik/clamp, file/Rx metadata, auth/input limits, tanpa storage keys, foreign/missing 404, isolasi dua pasien dan empty/unrecorded states. Workspace/user sintetis dibersihkan.
- Browser localhost:3000 pengguna lulus untuk chart32/legend, selected history/empty, empat treatment/modal, file/resep tabs/details, refresh, mobile overflow, foreign metadata 404 serta empty32-unrecorded. TypeScript, scoped lint dan diff check lulus. Tidak menjalankan full build, migration/seed ulang atau membuat/merestart server. Tidak ada kandidat feedback Next.js baru.
- Dokumentasi `.doc/dental-record.md`; M21 dicentang selesai. Berikutnya M22 — Visit summary dan rincian pembayaran. M13 tetap ditunda. Perubahan formatter/skeleton dan direktori backups yang ada di workspace tidak dibersihkan atau ditimpa.
- Saran commit: `feat(dental-record): load scoped chart history and clinical metadata`.

## 2026-11-30 — M22 selesai: visit summary dan pembayaran DB

- Mengganti summary fixture dengan route dynamic visit ID, Suspense/loading skeleton, getMe/onboarding dan server ownership check/notFound. Menambah API summary private/no-store berscope patient/clinic/workspace, strict query dan 404 identik foreign/missing. Return-to login mendukung dynamic visit path.
- Read RepeatableRead sequential menyatukan appointment snapshot/reference/waktu, visit author/title/notes/aftercare, treatment/tooth/quantity, file metadata/Rx dan payment/receipt. DTO whitelist tanpa storage key/checksum; JSON aftercare divalidasi. Client memakai query berscope dengan initialData terotorisasi dan refresh error yang jelas.
- Billing menghitung total dari item, paid dari SETTLED saja dan balance; mendukung no-charge/paid/partial/unpaid, pending/voided tidak dianggap lunas. Receipt tampil hanya bila record ada dan settled amount/currency cocok. Data tidak konsisten gagal alih-alih memberi status Paid palsu. Synthetic visit/payment/receipt tetap berlabel contoh.
- Summary berbeda memiliki konten aktual masing-masing. Before/after/X-ray hanya metadata, tanpa gambar placeholder seolah foto klinis; empty states notes/aftercare/Rx/file/payment/next eksplisit. Next appointment memakai ID CONFIRMED future milik pasien; tidak ada fallback tanggal fixture.
- Record list/dialog dan appointment detail menautkan visit ID aktual; appointment DTO menambahkan visitId nullable. Notifications fixture lama menuju dental record agar tidak memakai summary ID statis. Print summary tersedia, PDF/receipt export M24 dan file/image download M23 tetap belum aktif; tidak membuat pembayaran atau mengirim pesan.
- `test:visit:summary` lulus untuk dua visit, totals/content/receipt, pending/partial/void/no-payment, actual next/no-next setelah cancel, appointment relation, return path serta auth/query/foreign 404. Auth-navigation check lulus. Workspace/user sintetis dibersihkan.
- Browser localhost:3000 pengguna lulus untuk record/appointment link → dynamic visit, paid receipt vs unpaid, metadata/aftercare/next, refresh, sidebar DOM persisten, mobile tanpa overflow/page error/blocking URL-hook error dan foreign 404 tanpa reference. Route typegen, TypeScript, scoped lint dan diff check lulus; tidak menjalankan full build, migration/seed ulang atau membuat/merestart server. Tidak ada kandidat feedback Next.js baru.
- Dokumentasi `.doc/visit-summary.md`; checklist M22 selesai. Berikutnya M23 — Storage file privat dan foto akun. M13 tetap ditunda; Home/notifications aggregate mengikuti milestone masing-masing.
- Saran commit: `feat(visit-summary): load scoped clinical details and actual billing`.

## 2026-11-30 — M23 selesai: storage privat dan foto akun

- Menggunakan konfigurasi S3 pengguna tanpa menampilkan credential; provider membutuhkan region garage, sehingga S3_REGION ditambahkan di .env.local. Adapter server-only AWS SDK mendukung S3 dan filesystem privat development di .data/private (Git ignore, luar public). Production menolak filesystem. Probe S3 put/read/delete dan anonymous-denied lulus.
- Menambah avatar/version/checksum/ownership FK dan antrean StorageDeletion melalui migration additive, serta memperbaiki grouping regex CHECK medical file metadata yang terpicu saat key lengkap diisi. Migration diterapkan guarded di development dan Prisma client di-generate.
- Upload own-avatar memeriksa Origin/session, bounded multipart body, maksimum 5 MB, signature/MIME, real decode/non-animation dan maksimum 16 MP. Sharp mengolah ulang WebP maksimum 512×512 tanpa metadata asli; key acak, nama user diabaikan. Transaksi owner lock mengganti metadata/user.image dan menjadwalkan old object; cleanup di luar DB transaction dan tetap retryable bila provider gagal.
- Avatar GET/metadata hanya untuk pasien sesi, version/key namespace dan checksum/size diperiksa. URL private/no-store dipakai Settings/header tanpa image optimizer. Upload menunggu scope/metadata siap agar hasil tidak hilang saat bootstrap mengganti cache; in-flight/pending/error/reload dan query invalidation tersedia. Personal fields/security/reminders masih preview sesuai milestone berikutnya.
- Medical download memeriksa own record/parent visit, scoped private key, signature/size/SHA-256 dan mengirim attachment aman dengan no-store/nosniff/CSP/same-origin. Foreign/missing/mismatched tidak mengirim data. Metadata DTO tidak membawa storage key; tombol download record/dialog/summary hanya aktif jika metadata siap. Seed metadata-only tetap tidak mengklaim file tersedia.
- Demo reset/cleanup mengantrekan key sebelum graph dihapus dan membersihkan avatar/image; worker tidak menghapus key yang masih direferensikan. Grace 5 menit untuk antrean umum, batch 50; replacement committed bisa langsung cleanup. Script storage:cleanup tersedia; scheduler produksi/rekonsiliasi orphan crash antara put dan metadata belum dipasang, dicatat di runbook.
- Adapter/integration lulus pada filesystem dan S3: bytes/MIME/size rejection, auth/Origin/ownership, WebP persistence/replacement, private medical attachment dan checksum rejection. Browser localhost:3000 pengguna lulus S3 upload/refresh/header, actual download bytes, foreign/unauth denial serta mobile. Percobaan awal memperbaiki module resolution script, bootstrap readiness dan penantian image load. Data/objek sintetis serta diagnostik sementara dibersihkan.
- TypeScript, scoped lint dan diff check lulus. Tidak menjalankan full build atau membuat/merestart server. Tidak ada kandidat feedback Next.js baru yang terverifikasi. Dokumentasi .doc/private-storage.md; M23 dicentang selesai, M13 tetap ditunda. Berikutnya M24 — PDF, receipt dan agreement download.
- Saran commit: `feat(storage): add private S3 files and persistent account photos`.

## 2026-11-30 — M24 selesai: PDF record, summary, receipt dan agreement

- Menambahkan renderer PDF server reusable berbasis PDFKit dengan Noto Sans/OFL, A4, wrapping/grid/rows, repeated header/footer/page numbers dan label synthetic. Data berasal dari snapshot DB, bukan HTML/browser print; PDF dibuat di memori dan tidak menjadi public file.
- Menambah endpoint record/visit/receipt/agreement PDF dan metadata accepted agreements dengan requirePortalPatient, strict query, scoped ownership, attachment/private/no-store. Foreign/missing identik 404. Receipt hanya dari record settled yang valid; tidak menciptakan receipt untuk visit pending. Agreement mengikuti acceptance/version published yang pernah diterima, termasuk status withdrawn, bukan versi aktif terbaru atau draft.
- Read/generation/audit memakai RepeatableRead, owner lock dan patient share lock. Migration DocumentDownload menyimpan actor, source/version, generatedAt, SHA-256 dan bytes tanpa isi medis. Audit mencatat berhasil generate sebelum response, bukan bukti download browser selesai. Demo cleanup mencakup audit.
- Full dental record berisi posisi32/notes/history/semua visit dan biaya/notes/aftercare/Rx/file metadata; summary dan receipt mencantumkan appointment reference/waktu dan billing aktual. Batas 100 visit/5000 child per jenis/200 halaman menghasilkan 413 tanpa truncation. File bytes terpisah dari metadata; privacy export M30 tetap scope lain.
- DownloadPdfButton reusable dengan pending/error/in-flight guard menggantikan dialog print-preview untuk PDF. Tombol record/summary/receipt terhubung ke API; Settings menampilkan actual accepted agreement version/date dan download masing-masing. Print current view tetap terpisah.
- `test:documents` lulus: empat PDF/header attachments dan audit, ownership/auth/input, foreign/missing 404 tanpa audit, serta signed version tetap benar setelah active version diganti di workspace uji. Browser localhost:3000 pengguna lulus keempat download, empat audit, foreign/anonymous denial dan tanpa page error/print dialog. Workspace/user sintetis dibersihkan.
- PDF skill QA memakai render/extraction native macOS: record5/visit2/receipt1/agreement2 halaman, chart/identitas/peso/accepted version/content diperiksa. Long paragraph/row lima halaman sampai marker akhir lulus. Header/footer digambar setelah body; latest render dan header-region extraction memverifikasi pemisahan area header. Optional Python renderer source build dihentikan dan diganti native tool yang tersedia.
- Migration additive development dan Prisma generation dilakukan dengan guard. TypeScript, scoped lint/diff check lulus. Tidak menjalankan full build, seed ulang atau membuat/merestart server; packaging fonts/deployment build mengikuti M34. Tidak ada kandidat feedback Next.js baru yang terverifikasi.
- Dokumentasi .doc/pdf-downloads.md; checklist M24 selesai. Berikutnya M25 — Personal details dan reminder preferences. M13 tetap ditunda.
- Saran commit: `feat(documents): generate scoped patient PDFs with download audit`.

## 2026-11-30 — M25 selesai: personal details dan reminder preferences

- Menghubungkan Settings ke API/DB berscope pasien/sesi/workspace: nama, tanggal lahir, mobile, sex/alamat dan lima flag reminder. Validasi memakai kontrak onboarding, strict input menolak email/identity injection. Patient dan User.name diperbarui atomik; email mempunyai alur auth terpisah.
- Migration additive diterapkan guarded di development dan Prisma client di-generate. profileVersion/reminderVersion terpisah, requestKey/hash idempotent, owner/patient lock dan SettingsChange audit menangani concurrent retry/stale update tanpa menyalin isi profil ke audit. Migration/import consent mempertahankan preferensi email/SMS terdahulu; onboarding baru mengikuti reminderConsent, newsletter tidak otomatis opt-in.
- TanStack settings query mempunyai skeleton/error, draft/dirty/saved server-confirmed, retry request yang sama saat hasil jaringan tidak pasti serta reload saved settings. Lima toggle menunggu respons server. Save menginvalidasi cache; header dan konteks halaman memakai identitas live hanya saat user/session/workspace cocok dengan hasil otorisasi route. Nama header/Home dan mobile/email Booking Review mengikuti sumber yang sama.
- Booking catalog menyediakan default email/SMS untuk draft baru. Pilihan draft yang sudah terbuka dan snapshot appointment terdahulu tetap tersendiri. Menyimpan preferensi tidak mengirim email/SMS; delivery M29 dan aggregate Home lainnya M31.
- Perubahan email memakai changeEmail/verify-email Better Auth. Demo `.invalid` tanpa pengiriman menyimpan link native selama 15 menit, hanya terbuka untuk owner session/patient/workspace/accountEmail yang sama. Akun terverifikasi melewati persetujuan alamat lama kemudian verifikasi alamat baru; email tidak berubah sebelum tahap akhir. Link asing/replay setelah perubahan ditolak; cleanup menghapus pesan/audit. Tidak mencetak token/native URL.
- Provider email belum dikonfigurasi dan M13 tetap ditunda: mode normal menonaktifkan perubahan email secara eksplisit, tanpa sukses/pengiriman palsu. Adapter delivery dan guard verifikasi demo perlu diperluas pada integrasi live M13. Security/password/2-step/Google tetap milestone berikutnya.
- `test:settings` lulus untuk persistensi identitas/lima flag, versi independen, concurrent identical retry satu audit, stale/key conflicts, validasi/auth/Origin/isolation dua pasien, native dua tahap dan pembatasan link sesi. Browser localhost:3000 pengguna lulus save/refresh, semua toggle, booking defaults, live header/Home melalui navigasi client, native verifikasi, mobile tanpa overflow/page error. Semua user/workspace uji dibersihkan.
- TypeScript, scoped lint dan diff check lulus; tidak menjalankan full build, seed ulang atau membuat/merestart server. Reporting pass tidak menemukan kandidat feedback Next.js baru yang terverifikasi. Dokumentasi `.doc/account-settings.md`, checklist M25 dicentang dengan batas email live. Berikutnya M26 — Password dan two-step sign-in (dependensi provider/M13 tetap berlaku).
- Saran commit: `feat(settings): persist personal details and reminder preferences`.

## 2026-12-01 — M28 selesai: in-app notifications

- Melanjutkan M28 sesuai permintaan; M26–M27 belum dikerjakan dan M13 tetap ditunda. Menambah Notification dengan composite patient/clinic ownership, sourceKey unik, kind/target constraints, index pagination/unread serta readAt persisten. Migration additive development diterapkan guarded dan Prisma client di-generate.
- Publisher server modular diintegrasikan ke transaksi booking create/reschedule/cancel. Source appointment/version/event dan cabang idempotency menjaga retry tidak membuat notifikasi ganda atau mengubah status baca. Rollback booking tidak meninggalkan notifikasi. Deskripsi berisi waktu snapshot/timezone, tautan membuka resource aktual.
- API GET/PATCH memakai requirePortalPatient, private/no-store, strict query/body, Origin guard dan owner lock untuk mutasi. DTO tidak mengirim patient/clinic/sourceKey/URL bebas. Target appointment/visit diperiksa ulang dalam scope; missing kembali ke daftar. Foreign/missing single read sama-sama 404; read ulang mempertahankan timestamp pertama. Mark-all dibatasi snapshot daftar agar notifikasi lebih baru tetap unread.
- Modal/badge memakai TanStack scoped query dengan pagination 10 item, counts aktual, skeleton/error/empty, server-confirmed mark single/all dan navigasi detail. Refetch saat modal dibuka/focus serta invalidasi mutasi; tanpa interval polling. Placeholder saat pagination, Close/Escape/outside-click dan layout mobile dipertahankan. Trigger menunggu bootstrap scope supaya modal tidak hilang akibat inisialisasi workspace. Fixture notifications lama dihapus.
- Seed sintetis idempotent menghubungkan confirmed appointment, visit update dan settled receipt pada resource yang dimiliki pasien; mencakup read/unread dan mempertahankan readAt saat seed ulang. Core seed dan demo workspace baru/reset memanggilnya sesudah resource/workspace siap. Seed template terarah `db:seed:notifications` dijalankan tanpa seed ulang seluruh aplikasi. Workspace demo lama tidak ditimpa; gunakan reset/login demo baru untuk contoh baru. Cleanup menghapus notifikasi sebelum resource/pasien.
- `test:notifications` lulus pada dua workspace: read/unread seed, replay seed, scope/auth/Origin/input, foreign/missing, pagination/clamp, mark-all boundary, dan tiga notifikasi tunggal pada create/reschedule/cancel beserta retry. Browser localhost:3000 pengguna lulus list/badge, single-read → detail, mark-all/refresh, pagination, failure menjaga unread lalu retry, empty/mobile tanpa overflow atau page error. User/workspace uji dibersihkan.
- TypeScript, scoped lint dan diff check lulus. Memakai server yang pengguna hidupkan; tidak membuat/merestart server atau menjalankan full build. Reporting pass tidak menemukan kandidat feedback Next.js baru yang terverifikasi. Empat file dengan edit pengguna sebelum task dipertahankan.
- Dokumentasi `.doc/notifications.md`; M28 dicentang di `.doc/plan.md`. Tidak mengirim email/SMS; M29 memerlukan provider/job tersendiri. API penulis klinis/admin belum ada; penulis visit/receipt mendatang harus memanggil publisher dalam transaksinya, seed bukan klaim integrasi admin live.
- Saran commit: `feat(notifications): persist scoped in-app notifications and read status`.

## 2026-12-01 — M30 selesai: export data privat dan closure demo terverifikasi

- Melanjutkan M30 sesuai permintaan, tanpa mengerjakan M26/M27/M29. Accepted agreement/version/PDF aktual dari M24 dipertahankan. Menambah modul privacy, API request/status/download/closure, PrivacyRequest/PrivacyAudit dan flag portalClosedAt melalui migration additive development guarded serta Prisma generation.
- Request export memerlukan password via native Better Auth verifyPassword, strict body/Origin dan pasien terotorisasi. Audit REAUTH_FAILED membatasi lima kegagalan per 15 menit. Export baru maksimal tiga per 24 jam; UUID requestKey, owner lock, RepeatableRead dan bounded retry konflik menjaga concurrent retry menghasilkan satu snapshot/audit.
- Snapshot JSON whitelist memuat profile/preferences/health/contact/appointments/clinical record/accepted agreements/notifications, tanpa credential/session token/storage key/actor operasional. File medis/foto berupa metadata atau unduhan privat terpisah, dinyatakan di UI/JSON. Batas 1000 baris per koleksi atau 2 MB gagal eksplisit tanpa truncation. Canonical JSON/hash/bytes diperiksa saat attachment diunduh.
- Export tersimpan privat di DB dan READY bertahan setelah refresh, berlaku 24 jam. Download owner-only private/no-store/nosniff/CSP, foreign/missing 404 identik dan expired 410; audit download sebelum response, bukan bukti file tersimpan di perangkat. Payload expired dibuang ketika status dibuka atau melalui privacy:cleanup; metadata/audit tetap. Scheduler deployment belum dipasang, akses expiry tetap ditegakkan server.
- Closure live dinonaktifkan di UI/backend karena kebijakan retensi klinik belum disetujui. Tidak menetapkan aturan/durasi retensi medis. Closure demo meminta password dan literal CLOSE, memeriksa binding workspace/session aktif, menyimpan CLOSED_DEMO/audit, menonaktifkan Patient/User portal access, membuang payload export/pesan verifikasi dan mencabut seluruh sesi dalam transaksi. Tidak menghapus/mengubah catatan klinis atau appointment. Lifecycle cleanup sintetis biasa tetap berlaku terpisah.
- Hook login, requireSession dan trigger PostgreSQL menolak akses/session baru pada akun tertutup; trigger memakai row lock untuk menyelaraskan login yang sedang berjalan dengan pencabutan sesi. UI membersihkan cache/sign-out dan menuju account-closed, menangani hasil closure yang tidak pasti melalui pemeriksaan auth. Placeholder preview request/closure lama dihapus; preview M26/M27 tetap terpisah.
- test:privacy lulus: reauthentication/limit, concurrent idempotent export, actual JSON counts/no secrets, scope/Origin/input, foreign/missing, expiry/purge, normal retention gate, typed demo closure, seluruh sesi tercabut, login/DB session creation ditolak, clinical records tetap serta audit/request persisten. Browser localhost:3000 pengguna lulus password dialog/export attachment/refresh, CLOSE confirmation/closed page, session denial/retained visits, mobile tanpa overflow/page error. Seluruh user/workspace/klinik sementara dibersihkan.
- TypeScript, scoped lint dan diff check lulus; tidak menjalankan full build atau membuat/merestart server. Reporting pass tidak menemukan kandidat feedback Next.js baru yang terverifikasi. Dokumentasi `.doc/privacy.md`, checklist M30 selesai dengan batas aktivasi live eksplisit; M13/M26/M27/M29 tetap belum dikerjakan sesuai status sebelumnya.
- Saran commit: `feat(privacy): add private data exports and verified demo account closure`.

## 2026-12-01 — M31 selesai: Home memakai aggregate pasien aktual

- Menambah API Home private/no-store/strict query, requirePortalPatient dan read RepeatableRead sequential; DTO whitelist dengan asOf/timezone klinik. Greeting/nama/tanggal, next CONFIRMED future, clinician note, chart counts, last completed cleaning, health/agreement checklist, recent visits serta unread count berasal dari sumber DB yang sama dengan halaman terkait.
- Menghapus semua fixture Home, termasuk tanggal/name/note/progress/ID appointment/visit serta alamat/map/jam buka yang belum disimpan. Chart parsial tetap unrecorded, bukan healthy; appointment lewat/NO_SHOW tidak dianggap visit selesai. Agreement memakai actual unwithdrawn acceptance/version dan skipped health questions dinyatakan. Empty/first/no-next/cancelled/plan-empty states eksplisit dan synthetic content berlabel.
- Karena model rencana belum ada, menambah TreatmentPlanItem dengan posisi unik, patient/clinic FK serta composite FK appointment ownership. Status/progress diturunkan dari appointment actual, bukan tanggal atau tebakan diagnosis. Cancel/missed/pending tidak menjadi done; reschedule mengikuti tanggal baru, link done menuju visit jika tersedia. Maksimal delapan item di Home, total/progress semua item dan batas ditampilkan jelas. Tidak membuat CRUD klinisi atau otomatis menautkan booking berdasarkan nama layanan.
- Migration additive development guarded dan Prisma generation diterapkan. Core seed serta seed treatment-plan terarah membentuk empat item synthetic template tanpa overwrite; demo clone memetakan appointment ID milik workspace dan cleanup menghapus plan sebelum resource terkait. M30 privacy export menambahkan plan. Seed template terarah dijalankan tanpa core seed ulang; demo lama tidak ditimpa, contoh tersedia melalui demo baru/reset.
- TanStack scoped Home query memakai stale30s, signal cancellation, skeleton/error/retry dan persistent portal shell. Existing booking/health/Settings mutations menginvalidasi Home; read notification ditambah invalidasi Home. Quick actions/detail/reschedule/visit links actual. Tidak ada polling, klaim nothing-to-do atau provider/message send baru.
- Memperbaiki timestamp seed appointment notification yang dapat berada di masa depan setelah shift tanggal template. Timestamp contoh baru/reset di-clamp ke waktu pembuatan sehingga mark-all snapshot mencakupnya; read state workspace lama tidak diubah. Ini masalah data demo, bukan feedback Next.js.
- test:home lulus: consistency record/appointment sources, actual plan/progress/reschedule/cancel, booking/new next, unread readback, ownership/query/auth guards, identity/partial-chart isolation serta empty/withdrawn states. Browser localhost:3000 pengguna lulus actual links/visit/plan, notification dan health edit → cached Home tanpa reload, booking UI → next visit aktual, mobile tanpa overflow/page error. User/workspace uji dibersihkan.
- TypeScript, scoped lint dan diff check lulus; tidak menjalankan full build atau membuat/merestart server. Reporting pass tidak menemukan kandidat feedback Next.js baru yang terverifikasi. Dokumentasi `.doc/home.md`; checklist M31 selesai. Milestone yang ditunda tetap mengikuti status sebelumnya; berikutnya M32 asset/demo completeness.
- Saran commit: `feat(home): load patient dashboard aggregates and treatment plans`.

## 2026-12-01 — M32 selesai: asset Pexels dan kelengkapan demo

- Menambah db:seed:assets opsional dengan tiga query statis/per_page1, source allowlist, timeout/bounded response, decode/re-encode WebP serta Authorization hanya ke API. Manifest publik menyimpan SHA/source/photographer, search metadata cache privat di .data/pexels, atomic manifest/lock, retry cooldown dan opsi offline/refresh. Tidak ada credential atau query data pasien pada manifest/log/browser.
- Seed live mengambil tiga gambar dan diperiksa visual: dua ilustrasi profesional dental dan interior. Run pertama 3 search/3 download, run kedua 0/0 reused3. WebP kecil dan attribution disertakan bersama tiga fallback SVG. Home clinic/next dentist serta selected booking dentist menampilkan asset hanya pada workspace demo, dengan kredit fotografer/foto Pexels dan label bukan orang/klinik sebenarnya. Runtime tidak memanggil API, missing/error memakai lokal.
- Melengkapi empat file contoh template dengan source generated sintetis, label bukan patient image/X-ray dan MIME PNG. Route privat ownership yang sama menghasilkan attachment PNG bermarkah jelas tanpa upload/copy objek S3 atau foto stok sebagai bukti klinis. DTO generatedExample dibedakan dari hasStoredFile; metadata-only biasa dan validasi file tersimpan M23 tetap berlaku. Existing visits, settled receipt dan pending payment dipertahankan. Seed template terarah dijalankan, core seed baru mempunyai source tersebut, demo lama tidak ditimpa otomatis.
- Menambah preset complete/empty/partial pada reset demo login, persisted dataPreset + DB CHECK, dengan owner/session/Origin/expiry/cooldown/confirmation guard yang sama. Empty membersihkan clinical/booking/plan tanpa menghilangkan health/onboarding; partial menyimpan lima posisi dan 27 unrecorded dengan FK/history/treatment terjaga. Registration tetap complete, preset lain ditolak jelas. Cache/workspace lama diganti dan pengunjung lain tidak berubah.
- Migration additive development dan Prisma generation diterapkan guarded. Cache Prisma development kini membandingkan generated public scalar-field signature agar field baru pada existing model tidak tertahan singleton lama, tanpa restart server atau metadata runtime internal.
- test:assets lulus untuk offline/provider failure cooldown, attribution/limits/header separation, cached rerun dan repair tanpa search; memakai mock/temp directory tanpa quota. test:demo:completeness lulus untuk full clinical/receipt/plan/assets, PNG download privat/no cross-user, empty/partial, cooldown dan ID lama invalid/isolation. Browser localhost:3000 pengguna lulus gambar/kredit, image-failure fallback SVG, real PNG download, reset empty/partial, mobile/no page errors. Workspace/user sementara dibersihkan. Existing dental-record assertion mengikuti generated demo availability baru.
- TypeScript, scoped lint dan diff check lulus. Tidak menjalankan full build, core seed ulang, membuat/merestart server atau mengunggah file contoh ke S3. Reporting pass tidak menemukan kandidat feedback Next.js baru yang terverifikasi. Dokumentasi .doc/demo-assets.md dan public asset README; M32 dicentang. Berikutnya M33 audit cache/akses; milestone auth/delivery yang ditunda tetap sesuai status sebelumnya.
- Saran commit: `feat(demo): add cached Pexels assets and complete demo presets`.

## 2026-12-01 — M27 selesai: Google sign-in dan koneksi akun

- Membaca GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET dari .env.local melalui schema server, tanpa menampilkan/menulis ulang nilainya. Menambah contoh env dan provider Google native Better Auth, select_account/verified email, account token encryption serta menonaktifkan native HTTP token/account-info endpoints yang tidak dibutuhkan portal. Tidak membuat OAuth token/state system sendiri atau mengimpor foto Google ke avatar pasien.
- Login memakai signIn.social, callback native /api/auth/callback/google lalu /auth/complete (Suspense) → getMe/postLoginPath/safe returnTo. User baru ke Create account, onboarding parsial ke tahap tersimpan. Email wizard tetap mengikuti sesi meskipun draft diedit sebelum bootstrap selesai; password tidak diminta untuk sesi OAuth authenticated. Halaman error memetakan kode aman tanpa raw error_description/provider payload.
- Settings GoogleControl memuat connection status dari own account row lewat API private/no-store/strict query. Connect memakai linkSocial untuk portal patient normal; disableImplicitLinking/same-email/verified-provider policy mencegah silent merge/email mismatch. Memulai OAuth tidak menampilkan Connected sebelum callback membuat row. Profil/avatar existing tidak ditimpa saat link.
- Disconnect memakai konfirmasi UI, unlinkAccount native/fresh session dan own Google account guard; tetap harus ada credential password yang terisi. Native action menolak unlink credential, foreign/last method, demo/closed/inactive access. Google-only tidak diberi aksi disconnect aktif. Caption password fixture di Settings diganti keterangan truthful; M26 tetap belum dikerjakan.
- Anonymous MODE_DEMO atau principal demo memakai aksi berlabel Simulate dan tidak mengirim OAuth/link request atau menyimpan koneksi palsu. Native hooks juga menjaga jalur langsung dan callback demo. Mode normal tidak mengklaim configured/Connected jika pair credential belum lengkap.
- Menyesuaikan M30 untuk Google-only: status canVerifyPassword dan UI menonaktifkan export creation berbasis password dengan alasan, bukan meminta password yang tidak dimiliki. Provider reauthentication/set-password masih pekerjaan lanjutan; export password user dan unduhan existing tidak diubah, closure live tetap menunggu kebijakan retensi.
- test:google lulus di proses CLI normal sementara: native OAuth init URL/state/PKCE/redirect, explicit-link options, no-connected on initiation, owned unlink/last-method/foreign guard, missing Patient → onboarding, demo deny, invalid callback dan disabled token endpoints. Browser localhost:3000 lulus status/disconnect native UI dengan row sintetis, last-method/Google-only privacy helper, real local OAuth-initiation endpoint tanpa external redirect harness, sanitized error, demo simulation tanpa OAuth calls dan mobile. Seluruh clinic/user uji dibersihkan; tidak mengubah akun riil pengguna.
- File env sudah normal, proses server awal masih demo; user merestart server sendiri. Sesudah itu user mengonfirmasi Google OAuth asli berhasil sampai Create account, memverifikasi consent/token exchange dengan credential yang disiapkan. Real Settings link/email mismatch dan domain production belum diuji langsung; native policy/guard diuji terarah dan batasnya didokumentasikan.
- TypeScript, scoped lint dan diff check lulus; tidak menjalankan full build, migration, deploy atau membuat/merestart server sendiri. Reporting pass tidak menemukan kandidat feedback Next.js baru yang terverifikasi. Dokumentasi .doc/google-sign-in.md/.doc/privacy.md; M27 dicentang dengan hasil manual user. M13/M26/M29 dan milestone audit/deployment tetap sesuai status sebelumnya.
- Saran commit: `feat(auth): add Google sign-in and explicit account linking`.

## 2026-12-01 — Email pada header dan personal details

- Mengganti nomor pasien panjang yang ditampilkan di header portal dan bagian foto Personal details dengan email identitas sesi yang sama. Header membatasi lebar/truncate dengan title berisi email penuh; email profil dapat wrap agar tidak overflow.
- Perubahan tampilan tidak mengubah nomor pasien/ID yang disimpan. Scoped lint dan diff check lulus; tidak menambah test/full build atau menjalankan server. Reporting pass tidak menemukan kandidat feedback Next.js baru. Perubahan M27 yang masih di workspace dipertahankan.
- Saran commit: `fix(profile): display account email instead of patient number`.

## 2026-12-01 — Fix duplicate key Settings

- PersonalDetailsForm dan SettingsReminders sebelumnya memakai revision yang sama sebagai sibling key (awal 0). Mengganti key menjadi personal-details-{revision} dan reminders-{revision}; reset editor setelah reload tetap berjalan dengan identitas komponen unik.
- Scoped lint dan diff check lulus. Tidak menambah test/build atau menjalankan server untuk perubahan dua key ini. Reporting pass: kesalahan key aplikasi, bukan kandidat feedback Next.js.
- Saran commit: `fix(settings): use unique keys for profile and reminder editors`.

## 2026-12-01 — M13: reset password Resend dan outbox demo

- M09 sudah selesai; permintaan email dilanjutkan sebagai M13 yang sebelumnya ditunda. Adapter memakai Resend sesuai pilihan pengguna, dengan RESEND_API_KEY/RESEND_FROM_EMAIL server-only. GET domain mengonfirmasi sender domain verified; hanya RESEND_FROM_EMAIL di .env.local diperbarui, tanpa menampilkan credential. Pengguna memilih uji inbox nanti; tidak mengirim email riil melalui tools atau mengklaim delivery berhasil.
- Forgot password/Check email/set password kini memakai native Better Auth, token 30 menit sekali pakai, respons generik, Origin guard dan cooldown/rate limit email/IP dengan HMAC. Endpoint request HTTP native ditutup agar wrapper tetap menjadi jalur publik. Reset mencabut semua sesi, membatalkan link lain dan menuju konfirmasi tanpa token. Akun tanpa credential dapat membuat password via inbox; privacy helper Google-only menautkan alur ini.
- AuthEmail migration 20261201050000_auth_mail dan Prisma generation diterapkan guarded. Outbox menggunakan Next after, lease/row lock, retry/backoff, CAS dan provider idempotency. ACCEPTED hanya berarti diterima provider; URL dipurge setelah accepted/expired/reset. Eligibility memakai waktu aplikasi agar konsisten dengan expiry native. CLI auth:mail:send tersedia untuk batch guarded; scheduler production/retensi metadata masih M34, reminder M29 terpisah.
- Demo selalu no-send: link terikat signed entry/session milik sendiri, menolak foreign/template/workspace tidak aktif, dibuang saat cleanup. Reset mencabut sesi demo; pengguna dapat memulai demo baru, resume workspace lama tidak dijanjikan. M25 verifikasi perubahan email normal dan M26 tidak diaktifkan oleh task ini.
- Integrasi normal lulus: known/unknown response, throttle, HTTP bypass denial, mocked provider retry/idempotency/purge, weak password denial, session revoke, old/new password, used/expired token dan credential creation. Integrasi demo lulus untuk dua principal terisolasi, anonymous/foreign denial dan nol provider sends. Browser localhost:3000 milik pengguna lulus request/check/countdown/reset/complete, mobile dan login baru melalui outbox demo terisolasi. Data sementara dibersihkan.
- TypeScript lulus. Scoped lint menemukan update state effect Check email; diganti callback fetch dengan cleanup guard dan diperiksa ulang. Tanpa full build atau membuat/merestart server. Tidak ada kandidat feedback Next.js baru yang terverifikasi. Perubahan .gitignore dan penghapusan backup milik pengguna dipertahankan.
- Dokumentasi: .doc/password-reset.md, plan, privacy dan Google sign-in. Langkah berikutnya: pengguna menguji inbox/spam dan reset riil saat siap; production scheduler/deployment tetap perlu konfigurasi terpisah.
- Saran commit: `feat(auth): add Resend password reset and private demo outbox`.
