<div align="right">

[English](README.md) · **Bahasa Indonesia**

</div>

# Lapangin: pemesanan lapangan, harga dinamis, keanggotaan, dan turnamen untuk tempat olahraga

[![Vue.js](https://img.shields.io/badge/Vue.js-4FC08D?style=flat-square&logo=vuedotjs&logoColor=white)](#tech-stack)
[![Quasar](https://img.shields.io/badge/Quasar-1976D2?style=flat-square&logo=quasar&logoColor=white)](#tech-stack)
[![Hono](https://img.shields.io/badge/Hono-E36002?style=flat-square&logo=hono&logoColor=white)](#tech-stack)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)](#tech-stack)
[![MQTT](https://img.shields.io/badge/MQTT-660066?style=flat-square&logo=mqtt&logoColor=white)](#tech-stack)
[![ESP32](https://img.shields.io/badge/ESP32-E7352C?style=flat-square&logo=espressif&logoColor=white)](#tech-stack)
[![WhatsApp](https://img.shields.io/badge/WhatsApp-25D366?style=flat-square&logo=whatsapp&logoColor=white)](#tech-stack)

Lapangin mengelola satu tempat olahraga (futsal, bulu tangkis, atau padel): jadwal per lapangan per jam, harga jam sibuk, pemesanan dan uang muka, keanggotaan, turnamen, sewa perlengkapan, dan okupansi. Pemain melihat slot kosong per lapangan, memesan, dan membayar uang muka. Sistem mengunci slot, mengirim pengingat, dan mengatur penjadwalan ulang serta pemain yang tidak datang (no-show). Pengelola memantau okupansi di dasbor, menjalankan turnamen dengan bagan otomatis, dan opsional menyalakan lampu lapangan sesuai jadwal.

**Bentuk produk:** aplikasi seluler hibrida (Android dan iOS) untuk pemain, dasbor web untuk pengelola, dan layanan backend. Pemain memesan dari ponsel saat jam ramai malam hari; pengelola dan kasir bekerja di laptop atau tablet di meja depan.

## Daftar isi

- [Latar belakang](#latar-belakang)
- [Peran dan hak akses](#peran-dan-hak-akses)
- [Fitur](#fitur)
- [Manfaat](#manfaat)
- [Referensi desain](#referensi-desain)
- [Arsitektur](#arsitektur)
- [Tech stack](#tech-stack)
- [Model data](#model-data)
- [Alur utama](#alur-utama)
- [Keamanan dan keandalan](#keamanan-dan-keandalan)
- [Pengujian](#pengujian)
- [Fase pengembangan](#fase-pengembangan)
- [Penyesuaian](#penyesuaian)
- [Status](#status)
- [Memulai](#memulai)
- [Penulis](#penulis)

## Latar belakang

Pemesanan lewat obrolan menimbulkan pesanan ganda, jam kosong yang tidak terisi, uang muka yang terlupa, dan pemain yang hilang tanpa kabar (no-show). Turnamen dijalankan di atas kertas dan sewa perlengkapan tidak tercatat. Pengelola tidak tahu jam mana yang menguntungkan, atau apakah satu slot kosong pukul 14.00 hari Selasa itu masalah harga atau masalah pemasaran.

Pemain terbiasa memesan lewat telepon dan mau membayar di muka bila slotnya pasti. Jam sepi bisa diisi dengan harga dinamis dan keanggotaan, sementara turnamen membawa pemain baru dan pendapatan tambahan. Sistem pemesanan layak dipakai bila benar pada beberapa saat yang menentukan: dua orang menekan slot terakhir bersamaan, pembayaran masuk dua kali, lapangan ditutup karena hujan.

## Peran dan hak akses

Satu pemesan per instalasi (satu tempat), bukan multi-tenant. Satu tempat dengan banyak lapangan adalah hal biasa dan bukan multi-tenant; beberapa usaha terpisah akan menjadi pertanyaan terbuka untuk pemilik. Peran adalah kontrol akses di dalam satu tempat, ditegakkan di server. Menyembunyikan menu di aplikasi bukan kontrol akses.

| Peran | Siapa | Boleh | Tidak boleh |
| --- | --- | --- | --- |
| **Pemilik** | Pemilik tempat | Semuanya: lapangan, harga dan aturan, hari libur, keanggotaan, refund dan pemakluman, laporan dan pendapatan, pengguna, integrasi, cadangan, log audit | Menghapus atau mengubah log audit |
| **Manajer** | Pengelola tempat | Mengatur jadwal, menutup lapangan, menetapkan harga dalam batas pemilik, menyetujui refund sampai batas tertentu, membuat turnamen dan keanggotaan, melihat laporan | Mengelola pengguna dan integrasi, mengubah kebijakan uang muka dan pembatalan, melihat entri keamanan di log audit |
| **Kasir** | Staf meja depan | Membuat dan mengubah pemesanan, menerima pembayaran di tempat, menandai kedatangan dan no-show, menyewakan perlengkapan, menyalakan lampu manual, melihat jadwal hari ini | Melihat laporan pendapatan, mengubah harga, refund di atas batas, menutup lapangan |
| **Staf turnamen** | Wasit atau pembantu acara | Melihat turnamen dan pertandingan yang ditugaskan, memasukkan dan mengoreksi skor (dengan jejak audit), menandai menang WO | Melihat pembayaran, pemesanan pemain biasa, atau pengaturan admin turnamen lain |
| **Pemain** | Pelanggan pengguna aplikasi | Melihat slot kosong, memesan, membayar, menjadwal ulang dan membatalkan sesuai aturan, ikut turnamen, melihat riwayat, keanggotaan, dan skor kehadiran sendiri | Melihat data pemain lain atau pemesanan lain, mengubah harga, menandai no-show sendiri sebagai lunas |
| **Pengunjung publik** (tanpa login) | Siapa saja | Melihat tempat, lapangan, harga publik, dan bagan turnamen yang ditandai publik | Memesan, atau melihat data pemain mana pun |

Tindakan sensitif (refund, pemakluman no-show, koreksi skor setelah selesai, penimpaan harga manual, menutup lapangan yang sudah ada pemesanannya, perintah lampu manual) wajib disertai alasan dan selalu ditulis ke log audit: siapa, apa, mengapa, dan kapan.

## Fitur

**Lapangan dan jadwal**
- Lapangan dengan tipe (vinyl, rumput sintetis, kaca, lapangan keras), cabang olahraga, kapasitas, dan jam buka per hari, termasuk jam berbeda di akhir pekan dan hari libur.
- Slot per jam (atau per 30 menit) dengan durasi minimum; pemesanan berurutan oleh pemain yang sama digabung menjadi satu blok, dan celah kurang dari satu slot antar pemesanan bisa diblokir oleh aturan agar tidak tersisa pecahan yang tidak bisa dijual.
- Lapangan yang dipakai bersama beberapa olahraga (misalnya aula bergaris bulu tangkis atau futsal) memblokir lapangan yang tumpang tindih saat salah satunya dipesan.
- Menutup lapangan karena perawatan, hujan, atau acara; pemesanan yang terdampak ditawari pindah ke lapangan lain bertipe sama atau refund penuh, dan setiap pemain terdampak diberi tahu.
- Kunci slot sementara (misalnya 10 menit) selama pemain membayar; kedaluwarsa bila tidak dibayar sehingga slot terbuka lagi, dan pemain melihat hitung mundur.
- Slot disimpan dalam zona waktu tempat dengan waktu mulai dan selesai eksplisit, sehingga pemesanan yang melewati tengah malam diperlakukan sebagai satu blok.

**Harga dinamis**
- Harga dasar per lapangan dengan pengali jam sibuk, akhir pekan, dan hari libur dari kalender yang bisa disunting.
- Diskon jam sepi otomatis sampai batas bawah yang ditetapkan manajer, dan diskon menit terakhir untuk slot yang segera mulai dan masih kosong.
- Harga dikunci saat pemesanan; perubahan tarif tidak pernah mengubah pemesanan yang ada, dan rinciannya (dasar, pengali, diskon, perlengkapan) disimpan di pemesanan.
- Harga anggota dan kode promo dengan masa berlaku dan batas pemakaian; aturan tidak menumpuk kecuali aturan menyatakan begitu, dan aturan yang menang ditampilkan.
- Harga berupa rupiah bilangan bulat, dan pembulatan mengikuti kebijakan yang dikonfigurasi.

**Pemesanan dan uang muka**
- Uang muka persentase atau bayar penuh; sisanya dibayar di tempat dan dicatat kasir beserta metodenya.
- Pembayaran dikonfirmasi lewat notifikasi bertanda tangan dan idempoten; pemesanan dengan notifikasi ganda tidak ditagih dua kali, dan pembayaran yang masuk setelah kunci kedaluwarsa direfund atau slot ditawarkan ulang bila masih kosong.
- Pemesanan grup dengan pembayaran patungan: satu tautan bayar per anggota dan batas waktu; bila tidak lengkap pemesanan dibatalkan menurut aturan dan pembayaran direfund.
- Pemesanan atas nama pemain oleh kasir (datang langsung atau telepon), dengan nomor telepon sebagai identitas minimum.
- Satu pemain tidak boleh menahan lebih dari jumlah tertentu pemesanan belum dibayar sekaligus, untuk mencegah penimbunan slot.
- Konfirmasi dengan kode yang bisa dipindai kasir saat kedatangan.

**Penjadwalan ulang, pembatalan, dan no-show**
- Penjadwalan ulang gratis sampai batas waktu (misalnya 6 jam sebelumnya), setelah itu dikenai biaya atau ditolak; pindah ke slot lebih mahal menagih selisihnya dan pindah ke slot lebih murah tidak mengembalikan selisih kecuali aturan menyatakan begitu.
- Pembatalan bertingkat: refund penuh, sebagian, atau tanpa refund menurut selisih waktu sebelum mulai; refund kembali lewat metode asal atau sebagai saldo tempat.
- Penutupan lapangan atau pembatalan karena cuaca oleh tempat selalu refund penuh atau pindah gratis.
- No-show ditandai kasir setelah masa toleransi (misalnya 15 menit); uang muka hangus dan slot dijual ulang bila waktunya cukup.
- Skor kehadiran per pemain; no-show berulang mewajibkan bayar penuh di muka, dan pemilik boleh memaklumi satu kasus dengan alasan.

**Keanggotaan**
- Paket (jam per bulan, diskon tarif, prioritas pemesanan, jendela pemesanan di muka) dengan masa berlaku.
- Kuota jam hangus atau sebagian terbawa menurut aturan paket; pembekuan dibatasi jumlah dan lamanya.
- Pemesanan tetap mingguan; bila bentrok dengan penutupan atau hari libur ditawarkan waktu pengganti, dan sesi yang dilewati mengikuti aturan paket.
- Kuota dipakai saat sesi selesai, bukan saat dipesan; sesi yang dibatalkan atau no-show mengikuti aturan pembatalan.

**Turnamen**
- Format gugur, grup lalu gugur, dan liga; tim atau perorangan dengan batas pendaftar, tenggat, dan biaya.
- Bagan dan jadwal pertandingan dibuat otomatis (termasuk bye untuk jumlah ganjil dan unggulan) dan memblokir slot lapangan terkait; bentrok dengan pemesanan yang ada ditampilkan sebelum bagan dikunci.
- Skor dimasukkan staf atau wasit; bagan memperbarui dirinya sendiri dan skor yang salah bisa dikoreksi dengan jejak audit, membatalkan pertandingan yang bergantung padanya.
- Peserta yang mundur sebelum bagan dikunci diganti dari daftar tunggu; setelahnya lawan menang WO.
- Halaman bagan publik yang bisa dibagikan, serta hasil dan klasemen untuk liga dan grup dengan aturan pemecah seri.
- Catatan hadiah dan biaya per turnamen, sehingga tempat melihat berapa yang dihasilkan sebuah turnamen.

**Sewa perlengkapan, lampu, dan laporan**
- Sewa raket, bola, rompi, dan sepatu dengan stok harian, ditambahkan ke pemesanan atau dibayar di tempat; barang yang tidak dikembalikan atau rusak dicatat beserta biayanya.
- Lampu IoT opsional: relai menyala beberapa menit sebelum pemesanan dan mati setelahnya; bila perangkat tidak menjawab kasir diminta menyalakan manual. Pemesanan beruntun menjaga lampu tetap menyala.
- Laporan: okupansi per jam dan per lapangan, pendapatan menurut jenis (lapangan, perlengkapan, keanggotaan, turnamen), tingkat no-show, tingkat pembatalan, uang muka hangus, dan pemakaian keanggotaan; ekspor CSV.
- Ringkasan harian yang bisa dikirim pemilik ke WhatsApp sendiri.

**Notifikasi**
- Konfirmasi, pengingat (sehari sebelumnya dan beberapa jam sebelumnya), pemberitahuan jadwal ulang dan pembatalan, "slot daftar tunggu Anda terbuka", dan perubahan jadwal turnamen.
- Tautan WhatsApp atau adaptor, dan push di aplikasi; saluran yang gagal dicoba ulang dan beralih ke berikutnya, dan pemesanan tidak pernah bergantung pada pesan yang sampai.

**Administrasi**
- Kalender hari libur dan penutupan, kebijakan uang muka dan pembatalan, templat pesan, dan integrasi, semuanya dari dasbor.
- Cadangan harian dengan retensi dan pemulihan yang terdokumentasi; log audit tak terubah yang bisa disaring menurut pengguna, tindakan, dan tanggal.

## Manfaat

**Untuk pemesan:** jam kosong terisi, no-show terkendali, pendapatan tambahan dari turnamen dan sewa perlengkapan, dan data okupansi yang nyata.

**Untuk pemain:** slot yang pasti, harga yang transparan, penjadwalan ulang yang jelas, dan turnamen yang mudah diikuti.

## Referensi desain

Mengikuti `../../refrensi-design/mobile/mobile-padelisto-tournament.png`. Yang tampak di gambar: layar sambutan bergambar dengan kartu putih membulat dan tombol hitam "Continue", layar masuk dengan isian berikon, tombol hitam, dan login sosial, serta layar "Discover" dengan kartu pertandingan langsung, kartu turnamen dengan gambar sampul dan lencana klub, deretan statistik kecil (Category, Team, Match), tombol tambah hitam bulat, dan bilah bawah empat tab (Discover, Tournaments, Prize, Profile) dengan aksen biru-ungu. Dipakai untuk Lapangin: bilah bawah menjadi Jadwal, Pesanan, Turnamen, dan Profil, kartu turnamen dan statistik kecil untuk bagan, dan chip pil biru untuk status pemesanan.

## Arsitektur

```mermaid
flowchart LR
    A["Aplikasi Quasar/Capacitor<br/>pemain"] --> D["API Hono (Node.js)"]
    B["Dasbor web<br/>pengelola"] --> D
    D --> E[("PostgreSQL")]
    D --> F["SSE<br/>slot langsung"]
    D --> G["Antrian pekerjaan"] --> H["Adaptor pembayaran, WhatsApp"]
    D -- "MQTT" --> I["Relai lampu (opsional)"]
```

## Tech stack

Pemain memakai ponsel Android dan iOS, sedangkan pengelola bekerja di dasbor. Beban memuncak pada jam pemesanan malam dan akhir pekan, dan satu slot tidak boleh terjual dua kali.

| Lapisan | Teknologi | Alasan |
| --- | --- | --- |
| Aplikasi dan dasbor | Vue dengan Quasar, dibungkus Capacitor | Satu basis kode untuk Android, iOS, dan dasbor web, sehingga tim kecil cukup. |
| Backend | Hono, dijalankan di Node.js pada kerangka (Bun dimungkinkan kemudian) | Cepat dan ringan di server kecil untuk lonjakan pemesanan malam. Kerangka memakai Node.js karena Bun belum terpasang di mesin pengembangan; Hono berjalan di keduanya. |
| Database | PostgreSQL, satu database per pemesan | Kunci baris dan constraint mencegah slot ganda; bukan multi-tenant. |
| Pembaruan langsung | Server-sent events | Pemain melihat slot berubah saat orang lain memesan, tanpa memuat ulang. |
| Pekerjaan terjadwal | Antrian berbasis PostgreSQL | Kedaluwarsa kunci slot, pengingat, dan perintah lampu tanpa Redis. |
| IoT lampu | MQTT ke relai ESP32 (opsional) | Murah, toleran terhadap putus sambung, dan bisa dimatikan lewat konfigurasi. |
| Integrasi | Pembayaran dan WhatsApp lewat adaptor | Bisa dimatikan lewat konfigurasi. |
| Tes | Vitest (backend dan frontend) | Tes cepat dan bisa diulang di CI. |

## Model data

Player, Court, OpeningHours, PricingRule, Slot, Booking, Payment, SplitPayment, Membership, MemberQuota, Tournament, Team, Match, Score, Equipment, EquipmentRental, LightCommand, Notification, AttendanceScore, User, Role, AuditLog.

## Alur utama

- **Pemesanan:** slot dipilih, `terkunci` (sementara), `menunggu pembayaran`, `terkonfirmasi`, `berlangsung`, `selesai`. Cabang: `kedaluwarsa` (slot dilepas), `dibatalkan` (refund bertingkat), `dijadwal ulang`, `no-show` (uang muka hangus, slot dijual ulang bila mungkin).
- **Pembayaran:** notifikasi diterima, tanda tangan diperiksa, dicocokkan dengan kunci idempotensinya, pemesanan diperbarui sekali; pembayaran terlambat setelah kedaluwarsa menjadi refund atau ditawarkan ulang.
- **Turnamen:** `pendaftaran`, `bagan terkunci`, `berjalan`, `selesai`; koreksi skor menghitung ulang pertandingan yang bergantung.
- **Lampu:** perintah antri, dikirim lewat MQTT, diakui atau gagal; kegagalan meminta kasir menyalakan manual.
- Semua perubahan status ditulis ke log audit.

## Keamanan dan keandalan

- Hak akses per peran diperiksa di server; data kontak pemain seminimal mungkin.
- Constraint database (exclusion constraint pada lapangan dan rentang waktu) mencegah dua pemesanan pada slot yang sama, bahkan saat berebut.
- Notifikasi pembayaran diverifikasi tanda tangannya dan idempoten.
- Perintah lampu diautentikasi dan tidak pernah menjadi satu-satunya cara menyalakan lampu.
- Uang disimpan sebagai rupiah bilangan bulat, tidak pernah floating point.
- Pembatasan laju pada pemesanan publik, pendaftaran, dan login.
- Cadangan PostgreSQL harian terenkripsi, dengan uji pemulihan berkala.

## Pengujian

- Tes unit untuk harga dinamis, refund bertingkat, selisih harga jadwal ulang, dan kuota keanggotaan.
- Tes konkurensi untuk slot terakhir yang dipesan bersamaan, dan pembayaran yang masuk dua kali.
- Kedaluwarsa kunci slot dan pembayaran yang masuk setelahnya.
- Pembuatan bagan untuk jumlah peserta ganjil dan genap, bye, pengunduran diri, dan koreksi skor.
- Alur pemesanan sampai selesai termasuk penjadwalan ulang, pembatalan, dan no-show.
- Tes izin untuk setiap peran terhadap setiap endpoint sensitif.
- Aplikasi di jaringan lambat, dan koneksi putus di tengah pembayaran.
- Uji perangkat untuk relai lampu termasuk putus sambung.

## Fase pengembangan

1. Lapangan, jadwal, pemesanan, dan uang muka.
2. Harga dinamis, penjadwalan ulang, no-show, dan sewa perlengkapan.
3. Keanggotaan, pemesanan tetap, dan laporan okupansi.
4. Turnamen dengan bagan otomatis dan integrasi lampu IoT.

## Penyesuaian

Nama usaha, logo, warna, tipe dan jumlah lapangan, jam buka, tarif dan pengali, kalender hari libur, kebijakan uang muka dan pembatalan, paket keanggotaan, format turnamen, dan templat pesan, lewat konfigurasi, bukan dengan mengubah kode inti.

## Status

Kerangka proyek sudah terpasang dan berhasil dibuild: API Hono di Node.js (`backend/`) dan aplikasi Quasar (`frontend/`) dengan tes awal yang lulus dan CI. Lapisan database, pembungkus Capacitor, dan fitur belum diimplementasikan.

## Memulai

### Prasyarat

- Node.js 24+ dan npm
- PostgreSQL 16+ (dibutuhkan setelah lapisan database ditambahkan; tidak perlu untuk menjalankan kerangka)

### 1. Backend (API)

```bash
cd backend
npm install
cp .env.example .env
npm run dev                # http://localhost:3000  (cek kesehatan: /health)
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                # alamat dicetak oleh Quasar (port 9000 secara bawaan)
```

### Tes

```bash
cd backend && npm test && npm run typecheck && npm run build
cd frontend && npm test && npm run typecheck && npm run build
```

### Penerapan

Bangun dasbor dengan `npm run build` dan sajikan `frontend/dist/spa` sebagai berkas statis; jalankan API dengan Node.js di belakang Nginx dan database PostgreSQL. Kontainerisasi dibuat manual di VPS dan bukan bagian repositori ini.

## Penulis

**Rizky Eka Haryadi**  
[GitHub](https://github.com/Rizky28eka) · [LinkedIn](https://www.linkedin.com/in/rizky28eka/) · [Portfolio](https://heyeka.io)
