# LAPORAN UJI KOMPETENSI KEAHLIAN REKAYASA PERANGKAT LUNAK

## STRYNA — Aplikasi Penyewaan Lapangan Berbasis Web

**Bagian 2.6 sampai Lampiran**  
Nama: Amanda Nathania Artalita S  
Kelas: XII RPL-D  
Program Keahlian: Rekayasa Perangkat Lunak  
Sekolah: SMK Negeri 8 Malang  
Tahun: 2026

> Draf ini melanjutkan laporan dari subbab 2.6. Petunjuk dalam PDF template digunakan sebagai panduan isi, bukan disalin sebagai fakta. Uraian teknis disesuaikan dengan kode dan dokumentasi repositori STRYNA. Penanda **[Tempel screenshot ...]** perlu diganti dengan tangkapan layar aplikasi yang benar-benar dijalankan sebelum laporan dikumpulkan.

---

# 2.6 Query SQL: Tambah dan Ubah Data

Query berikut menunjukkan penambahan data booking dan pembaruan status booking. Nilai tanggal dan kode pada contoh dapat disesuaikan saat demonstrasi. Pastikan akun dan lapangan yang dirujuk sudah tersedia di database.

**Listing 2.1: Query INSERT booking**

```sql
INSERT INTO booking (
    kode_booking, user_id, lapangan_id, tanggal,
    jam_mulai, jam_selesai, durasi_jam, total_biaya, status
)
SELECT
    'STY-20261215-123456', u.id, l.id, '2026-12-15',
    '16:00:00', '18:00:00', 2, 230000.00, 'menunggu_pembayaran'
FROM users AS u
CROSS JOIN lapangan AS l
WHERE u.username = 'penyewa1'
  AND l.nama = 'STRYNA Futsal Arena'
  AND l.status = 'aktif';
```

Query tersebut menambahkan transaksi dua jam untuk akun penyewa dan lapangan yang dipilih. `SELECT` mengambil ID dari data yang sudah tersedia, sehingga ID tidak perlu ditebak. Nilai total Rp230.000 merupakan contoh perhitungan weekday pukul 16.00–18.00 berdasarkan seed: satu jam tanpa lampu Rp100.000 dan satu jam dengan lampu Rp130.000. Kode booking harus unik. Sebelum dijalankan, pastikan tanggal tidak lampau, jadwal belum bentrok, tarif tersedia, dan kode belum digunakan.

**Listing 2.2: Query UPDATE status booking**

```sql
UPDATE booking
SET status = 'dibayar',
    metode_pembayaran = 'Transfer Bank',
    updated_at = CURRENT_TIMESTAMP
WHERE kode_booking = 'STY-20261215-123456'
  AND status = 'menunggu_pembayaran';
```

Query tersebut mengubah booking yang masih menunggu pembayaran menjadi `dibayar` dan mencatat metode pembayaran. Kondisi status mencegah booking dengan status lain ikut diperbarui. Dalam aplikasi, perubahan ini dilakukan melalui aksi petugas agar validasi hak akses dan pencatatan audit log tetap berjalan.

# BAB III — IMPLEMENTASI FITUR

## 3.1 Teknologi yang Digunakan

| Komponen | Teknologi | Versi/dependensi proyek | Kegunaan |
|---|---|---|---|
| Bahasa frontend | TypeScript, HTML, CSS | TypeScript `~6.0.0` | Logika antarmuka, struktur halaman, dan tampilan. |
| Framework frontend | Vue 3 | `^3.5.42` | Membangun antarmuka berbasis komponen. |
| Build tool | Vite | `^8.2.2` | Menjalankan server pengembangan dan membangun frontend. |
| Bahasa backend | JavaScript (CommonJS) | Node.js disarankan `^22.18.0` atau `>=24.12.0` | Menjalankan layanan API. |
| Framework backend | Express | `^5.3.0` | Membuat endpoint REST API dan middleware. |
| Database | MySQL | Versi server mengikuti instalasi lokal | Menyimpan akun, lapangan, tarif, booking, dan audit log. |
| Driver database | mysql2 | `^3.24.6` | Menghubungkan backend ke MySQL dengan query berparameter. |
| Autentikasi | bcryptjs, jsonwebtoken | `^3.0.3`, `^9.0.3` | Hash password dan pembuatan/verifikasi token JWT. |
| Unggah berkas | Multer | `^2.5.0` | Menerima gambar lapangan JPG, PNG, atau WEBP dengan batas ukuran. |
| Ekspor laporan | ExcelJS | `^4.4.0` | Membuat berkas rekap pendapatan Excel dua sheet. |
| Bukti booking PDF | jsPDF | `^4.2.1` | Mengunduh bukti booking dalam PDF dari frontend. |
| Desain antarmuka | Figma | Versi web | Digunakan untuk merancang wireframe. Spesifikasi frame juga dicatat di `docs/02-wireframe.md`; berkas `.fig` tidak berada di repositori ini. |

Versi di atas mengikuti rentang versi pada `package.json`, bukan klaim versi runtime yang telah dipasang di setiap komputer. MySQL dikelola secara lokal sesuai konfigurasi `backend/.env`.

## 3.2 Struktur Folder Project

```text
D:\Stryna\
├── backend\
│   ├── config\database.js       # konfigurasi koneksi/pool MySQL
│   ├── controllers\             # logika request dan aturan bisnis
│   ├── middleware\              # autentikasi, role, dan unggah gambar
│   ├── models\                  # query dan akses data
│   ├── routes\                  # definisi endpoint API
│   ├── utils\                   # utilitas backend
│   ├── uploads\                 # berkas gambar yang diunggah
│   ├── server.js                 # entry point backend
│   └── seed.js                   # data awal/dummy
├── database\skema.sql           # definisi enam tabel MySQL
├── frontend\
│   └── src\
│       ├── assets\              # CSS dan aset tampilan
│       ├── components\          # komponen yang digunakan ulang
│       ├── view\                # halaman auth, penyewa, petugas, admin
│       └── router.ts             # rute dan penjagaan halaman
├── docs\                        # dokumentasi, alur, wireframe, panduan
└── README.md                     # instalasi dan rute aplikasi
```

Backend memisahkan rute, controller, model, dan koneksi database. Rute menghubungkan endpoint dengan controller; controller memvalidasi masukan dan menjalankan aturan proses; model mengelola query; `config/database.js` menyediakan koneksi MySQL. Frontend menggunakan halaman Vue di `frontend/src/view/`, layanan API, serta router untuk mengarahkan dan menjaga akses tiap role.

## 3.3 Fitur Autentikasi dan Otorisasi

Penyewa dapat mendaftar melalui halaman autentikasi. Pendaftaran membuat akun dengan role `penyewa`; password di-hash menggunakan bcrypt sebelum disimpan. Saat login, pengguna memasukkan email atau username lama beserta password. Backend membandingkan password dengan hash, memeriksa status akun aktif, lalu menerbitkan JWT. Frontend menyimpan token sesi dan meminta profil untuk memeriksa sesi. Logout menghapus data sesi di frontend dan mencatat aktivitas logout.

Endpoint terlindungi memeriksa token dan role melalui middleware backend. Router frontend juga mengarahkan pengguna ke halaman sesuai role. Pemeriksaan backend tetap menjadi pembatas akses utama.

| Role | Hak akses utama |
|---|---|
| Penyewa | Melihat jadwal, membuat booking sendiri, melihat riwayat dan bukti booking, serta membatalkan booking miliknya yang masih menunggu pembayaran. |
| Petugas | Melihat jadwal dan daftar booking, membuat booking atas nama penyewa, mengonfirmasi pembayaran, membatalkan booking, menandai booking selesai, dan melihat bukti booking. |
| Admin | Mengelola jenis lapangan, lapangan dan gambar, tarif, pengguna, rekap pendapatan, ekspor Excel, serta audit log. |

**[Tempel screenshot halaman login dan halaman pendaftaran di sini.]**  
*Gambar 3.1: Halaman autentikasi STRYNA.*

## 3.4 Fitur Jadwal dan Booking

Halaman jadwal menyusun pilihan waktu per jam dari `jam_buka` sampai sebelum `jam_tutup`. Slot ditampilkan tersedia atau terisi dengan mempertimbangkan booking yang statusnya bukan `dibatalkan`. Jadwal penyewa dan petugas menyediakan tampilan mingguan tujuh hari.

Saat booking dikirim, server memvalidasi kelengkapan data, tanggal, format jam, status lapangan, jam operasional, tarif setiap jam, dan konflik jadwal. Pemeriksaan konflik memakai lapangan dan tanggal yang sama serta kondisi irisan waktu. Booking yang dibatalkan tidak mengunci jadwal. Pengecekan dilakukan dalam transaksi database dengan penguncian baris lapangan untuk mengurangi risiko dua permintaan bersamaan memakai slot yang sama. Server kemudian menghitung biaya per jam, membuat kode booking, menyimpan status awal `menunggu_pembayaran`, dan menulis audit log.

**[Tempel screenshot jadwal harian/mingguan dan slot terisi/kosong.]**  
*Gambar 3.2: Halaman jadwal lapangan.*

**[Tempel screenshot formulir booking dan ringkasan biaya.]**  
*Gambar 3.3: Formulir booking.*

## 3.5 Fitur Pembayaran, Pembatalan, dan Penyelesaian

Booking baru berstatus `menunggu_pembayaran`. Penyewa hanya dapat membatalkan booking miliknya pada status tersebut. Petugas dapat mengonfirmasi pembayaran dari status menunggu menjadi `dibayar`, membatalkan booking yang masih menunggu atau sudah dibayar, dan mengubah status `dibayar` menjadi `selesai`. Setiap perubahan penting dicatat di audit log. Petugas juga dapat membuat booking atas nama penyewa dengan memilih akun penyewa aktif.

**[Tempel screenshot daftar booking petugas, detail booking, dan kontrol status.]**  
*Gambar 3.4: Daftar dan pengelolaan booking oleh petugas.*

## 3.6 Fitur Pengelolaan Data oleh Admin

Admin dapat menambah, mengubah, melihat, dan menghapus data jenis lapangan, lapangan, tarif, dan pengguna sesuai aturan relasi. Form lapangan memuat jenis, jam buka/tutup, jam mulai lampu, status, deskripsi, dan gambar. Unggah gambar menggunakan Multer dan mendukung JPG, PNG, atau WEBP dengan ukuran maksimum 5 MB.

Tarif disimpan per kombinasi lapangan, jenis hari (`weekday` atau `weekend`), dan penggunaan lampu. Perhitungan booking memakai tarif tanpa lampu sebelum jam mulai lampu dan tarif dengan lampu mulai waktu tersebut. Database memberi batasan unik pada kombinasi tarif dan mencegah penghapusan jenis/lapangan yang masih direferensikan sesuai foreign key `RESTRICT` pada skema proyek.

**[Tempel screenshot kelola jenis lapangan dan form lapangan.]**  
*Gambar 3.5: Pengelolaan jenis dan data lapangan.*

**[Tempel screenshot halaman kelola tarif.]**  
*Gambar 3.6: Pengelolaan tarif.*

**[Tempel screenshot halaman kelola pengguna.]**  
*Gambar 3.7: Pengelolaan pengguna.*

## 3.7 Fitur Bukti Booking, Rekap, dan Audit Log

Penyewa dapat melihat bukti booking miliknya; petugas dapat melihat bukti booking pada alur pelayanan. Bukti dapat dicetak melalui browser dan diunduh sebagai PDF. Admin dapat melihat rekap pendapatan berdasarkan rentang tanggal dan lapangan. Booking dengan status `dibayar` atau `selesai` menjadi dasar perhitungan pendapatan. Ekspor rekap tersedia sebagai berkas Excel (`.xlsx`) dengan dua sheet.

Halaman audit log menampilkan aktivitas seperti login, pembuatan booking, perubahan status, pengelolaan data, dan ekspor laporan, termasuk actor, waktu, detail, dan alamat IP jika tersedia. Daftar audit mendukung pencarian, pengurutan, dan paginasi.

**[Tempel screenshot bukti booking.]**  
*Gambar 3.8: Bukti booking.*

**[Tempel screenshot rekap pendapatan dan hasil unduhan Excel.]**  
*Gambar 3.9: Rekap pendapatan.*

**[Tempel screenshot halaman audit log.]**  
*Gambar 3.10: Audit log.*

## 3.8 Kode Kunci

**Listing 3.1: Pemeriksaan konflik waktu**

```sql
SELECT id
FROM booking
WHERE lapangan_id = ?
  AND tanggal = ?
  AND status <> 'dibatalkan'
  AND jam_mulai < ?
  AND jam_selesai > ?;
```

Parameter terakhir diisi jam selesai dan jam mulai yang diajukan. Dua syarat perbandingan waktu tersebut mendeteksi irisan rentang: booking lama harus mulai sebelum booking baru selesai dan berakhir setelah booking baru mulai. Booking yang dibatalkan dikecualikan. Controller menjalankan pemeriksaan ini dalam alur transaksi booking.

**Listing 3.2: Inti perhitungan tarif per jam (pseudocode)**

```text
tipe_hari = weekday jika Senin–Jumat, selain itu weekend
total = 0
untuk setiap jam dari jam_mulai sampai sebelum jam_selesai:
    pakai_lampu = 1 jika jam >= jam_mulai_lampu, selain itu 0
    ambil tarif sesuai lapangan, tipe_hari, dan pakai_lampu
    jika tarif tidak tersedia: batalkan proses booking
    total = total + harga_per_jam
```

Perhitungan dilakukan per jam agar booking yang melewati waktu mulai lampu dapat memakai dua tarif berbeda. Nilai tarif diambil dari tabel `tarif`; ambang lampu berasal dari `jam_mulai_lampu` pada tabel `lapangan`.

# BAB IV — PENGUJIAN

## 4.1 Skenario Pengujian

Tabel berikut merangkum skenario yang perlu dijalankan. Kolom hasil mengacu pada perilaku yang ditetapkan kode dan dokumentasi proyek; kolom ini bukan pengganti bukti screenshot dari sesi pengujian pada komputer pengguna. Isi hasil aktual dan lampirkan bukti setelah tiap skenario dijalankan.

| No. | Skenario dan data uji | Hasil yang diharapkan | Hasil aktual/bukti |
|---:|---|---|---|
| 1 | Login dengan email/username atau password salah. | Login ditolak dan pesan kesalahan kredensial ditampilkan. | Isi setelah dijalankan; screenshot bukti. |
| 2 | Login menggunakan akun nonaktif. | Login ditolak dengan informasi akun nonaktif. | Isi setelah dijalankan; screenshot bukti. |
| 3 | Penyewa mencoba membuka halaman atau endpoint admin. | Akses ditolak/dialihkan sesuai penjagaan role. | Isi setelah dijalankan; screenshot bukti. |
| 4 | Membuat booking pada slot yang telah dipakai booking aktif. | Server menolak konflik; jadwal tidak tersimpan ganda. | Isi setelah dijalankan; screenshot bukti. |
| 5 | Membuat booking yang melewati jam mulai lampu (contoh 16.00–18.00). | Total menjumlahkan tarif sebelum dan sesudah ambang lampu. | Isi setelah dijalankan; catat tanggal dan lapangan uji. |
| 6 | Mengirim booking dengan tanggal lampau, jam selesai <= jam mulai, atau di luar jam operasional. | Data tidak disimpan dan server mengembalikan validasi kesalahan. | Isi setelah dijalankan; screenshot bukti. |
| 7 | Petugas mengonfirmasi booking yang menunggu pembayaran. | Status menjadi `dibayar` dan aktivitas pembayaran tercatat di audit log. | Isi setelah dijalankan; screenshot bukti. |
| 8 | Admin menghapus jenis lapangan yang masih dipakai lapangan. | Penghapusan ditolak untuk menjaga relasi data. | Isi setelah dijalankan; screenshot bukti. |
| 9 | Penyewa mencoba membatalkan booking milik pengguna lain atau status bukan menunggu. | Server menolak tindakan yang tidak berhak/tidak sesuai status. | Isi setelah dijalankan; screenshot bukti. |
| 10 | Admin mengekspor rekap pendapatan. | Berkas Excel berhasil diunduh dan berisi data sesuai filter. | Isi setelah dijalankan; lampirkan hasil ekspor bila diperlukan. |

## 4.2 Bukti Pengujian

**[Tempel screenshot hasil skenario nomor 1: login dengan kredensial salah.]**  
*Gambar 4.1: Bukti pengujian skenario nomor 1.*

**[Tempel screenshot hasil skenario nomor 4: penolakan booking bentrok.]**  
*Gambar 4.2: Bukti pengujian skenario nomor 4.*

**[Tambahkan screenshot untuk skenario lain yang dianggap penting dan tulis nomor skenarionya pada keterangan.]**

## 4.3 Bug yang Ditemukan dan Perbaikannya

Dokumentasi proyek mencatat dua masalah logika yang telah diperbaiki. Tabel berikut merangkum masalah tersebut berdasarkan dokumentasi dan implementasi saat ini.

| Bug yang ditemukan | Penyebab | Perbaikan |
|---|---|---|
| Booking yang sudah dibatalkan masih dianggap mengisi slot. | Pemeriksaan ketersediaan tidak mengecualikan status booking batal. | Menambahkan kondisi status bukan `dibatalkan` pada pemeriksaan konflik dan penentuan slot. |
| Total biaya keliru ketika booking melintasi jam mulai lampu. | Tarif diterapkan ke seluruh durasi sebagai satu nilai. | Menghitung tarif untuk setiap jam berdasarkan tipe hari dan `jam_mulai_lampu`. |

# BAB V — MANUAL BOOK (PETUNJUK PENGGUNAAN)

## 5.1 Cara Login dan Daftar Akun

1. Jalankan database MySQL, backend, dan frontend sesuai langkah instalasi pada `README.md`.
2. Buka `http://localhost:5173` di browser.
3. Masukkan email atau username dan password, lalu pilih **Masuk**.
4. Untuk akun baru, pilih mode **Daftar**, isi data yang diminta, lalu kirim formulir. Pendaftaran membuat akun penyewa.
5. Jika kredensial salah, periksa kembali email/username dan password. Jika akun nonaktif, minta admin memeriksa status akun.

Akun berikut adalah akun dummy untuk demonstrasi lokal dari `backend/seed.js`. Jangan memakai password tersebut sebagai kredensial layanan nyata.

| Role | Email | Username lama | Password dummy |
|---|---|---|---|
| Penyewa | `penyewa1@stryna.test` | `penyewa1` | `Penyewa123` |
| Petugas | `petugas@stryna.test` | `petugas` | `Petugas123` |
| Admin | `admin@stryna.test` | `admin` | `Admin123` |

## 5.2 Panduan untuk Penyewa

1. Masuk dengan akun penyewa.
2. Buka menu jadwal untuk melihat lapangan, tanggal, slot per jam, dan tarif.
3. Pilih slot kosong atau buka form booking, lalu tentukan lapangan, tanggal, jam mulai, dan jam selesai.
4. Periksa durasi serta total biaya, kemudian kirim booking.
5. Buka riwayat booking untuk melihat status dan detail pemesanan.
6. Booking berstatus `menunggu_pembayaran` dapat dibatalkan oleh pemiliknya.
7. Buka bukti booking untuk mencetak melalui browser atau mengunduh PDF.
8. Jika jadwal sudah diambil pengguna lain, pilih slot atau waktu lain.

## 5.3 Panduan untuk Petugas

1. Masuk dengan akun petugas dan buka daftar booking atau jadwal.
2. Untuk pelanggan yang datang langsung, pilih pembuatan booking atas nama penyewa, pilih akun penyewa aktif, lalu lengkapi lapangan dan jadwal.
3. Saat pembayaran telah diterima, buka detail booking, pilih konfirmasi pembayaran dan metode pembayaran, lalu simpan.
4. Jika booking perlu dibatalkan, gunakan aksi pembatalan yang tersedia sesuai statusnya.
5. Setelah penggunaan lapangan selesai, ubah booking berstatus `dibayar` menjadi `selesai`.
6. Buka detail untuk melihat atau mencetak bukti booking.

## 5.4 Panduan untuk Admin

1. Masuk dengan akun admin.
2. Pada menu jenis lapangan, kelola kategori olahraga.
3. Pada menu lapangan, tambahkan atau ubah nama, kategori, jam operasional, waktu mulai lampu, status, deskripsi, dan gambar.
4. Pada menu tarif, atur harga per jam untuk weekday/weekend dan tanpa/dengan lampu.
5. Pada menu pengguna, kelola akun, role, status aktif, atau password sesuai kebutuhan.
6. Buka rekap pendapatan, pilih rentang tanggal/lapangan yang diinginkan, lalu unduh ekspor Excel.
7. Buka audit log untuk meninjau aktivitas sistem dan gunakan pencarian, filter, urutan, atau paginasi.

## 5.5 Logout

Pilih menu profil lalu **Keluar/Logout**. Aplikasi mengirim permintaan logout, menghapus token dan data sesi dari browser, kemudian kembali ke halaman autentikasi.

# BAB VI — PENUTUP

## 6.1 Kesimpulan

Berdasarkan pemeriksaan fitur dan skenario pada Bab IV, STRYNA menyediakan alur autentikasi dengan tiga role, pengelolaan jadwal dan booking, serta validasi konflik waktu pada backend. Sistem menghitung biaya berdasarkan tarif per jam, tipe hari, dan waktu mulai lampu, kemudian mendukung proses pembayaran, pembatalan, dan penyelesaian oleh role yang berwenang. Admin dapat mengelola data master, melihat rekap pendapatan, mengekspor Excel, dan meninjau audit log. Hasil aktual setiap skenario tetap perlu dicatat dari pengujian langsung dan dilengkapi bukti tangkapan layar.

## 6.2 Kendala dan Bug yang Belum Diperbaiki

| Kendala | Keterangan |
|---|---|
| Pembayaran masih dikonfirmasi petugas | Proyek belum mengintegrasikan payment gateway otomatis. |
| Pengujian pada lingkungan lokal | Dokumentasi yang tersedia berfokus pada penggunaan localhost; kapasitas produksi dan beban banyak pengguna belum dibuktikan melalui uji beban. |
| Bukti visual laporan | Screenshot harus diambil dari aplikasi yang dijalankan pada lingkungan pengguna dan ditempelkan sebelum laporan final. |
| Berkas desain Figma | Spesifikasi wireframe tersedia di repositori, tetapi berkas `.fig` dan tautan desain tidak tersedia di repositori yang diperiksa. |

## 6.3 Saran Pengembangan

1. Menambahkan integrasi payment gateway agar status pembayaran dapat diperbarui secara otomatis setelah pembayaran tervalidasi.
2. Menambahkan notifikasi kepada penyewa ketika booking dibuat atau statusnya berubah.
3. Menjalankan uji beban dan uji keamanan pada lingkungan staging sebelum aplikasi digunakan lebih luas.
4. Menyimpan dan mencantumkan tautan desain Figma final serta melengkapi dokumentasi dengan screenshot semua halaman.

# LAMPIRAN

| Lampiran | Keterangan/tautan |
|---|---|
| Wireframe Figma | Spesifikasi wireframe: `docs/02-wireframe.md`. Tautan berkas Figma final: **[isi tautan Figma jika tersedia]**. |
| Repository kode | Folder proyek STRYNA: `D:\Stryna`. Tautan repository remote: **[isi tautan GitHub/GitLab jika tersedia]**. |
| Skema database | `database/skema.sql` (enam tabel utama). |
| Dokumentasi alur | `docs/01-flowchart-dan-deskripsi.md`. |
| Panduan presentasi | `docs/03-panduan-presentasi.md`. |
| Ceklis persyaratan | `docs/04-ceklis-persyaratan.md`. |
| Screenshot implementasi | **[Tempel screenshot aplikasi sesuai Gambar 3.1–3.10.]** |
| Screenshot pengujian | **[Tempel bukti skenario pengujian dan beri nomor sesuai Bab IV.]** |

