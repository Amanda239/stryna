# 02 — Spesifikasi Wireframe UI (Sumber untuk Figma)

> **Catatan penting:** Figma adalah tool yang ditargetkan untuk desain antarmuka, tetapi repositori ini tidak berisi file `.fig`. Dokumen ini sengaja dibuat sebagai **spesifikasi wireframe tertulis**: setiap frame di bawah bisa langsung direproduksi di Figma (Frame 1440 × 900, grid 8 px, Auto Layout). Implementasi nyata ada di `frontend/src/view/**` dan CSS di `frontend/src/assets/css/{auth,admin,petugas,user}.css`.

## Konvensi desain

- **Frame desktop:** 1440 × 900; sidebar tetap 240 px di kiri; konten utama memakai 12-kolom grid dengan margin 32 px.
- **Komponen reusable di Figma:** `Sidebar`, `Topbar (breadcrumb + profil)`, `Panel`, `PrimaryButton`, `SecondaryButton`, `FormField`, `Table`, `StatusBadge`, `Pagination`, `Alert`, `Modal`, `TimeSlot`, `ReceiptCard`.
- **Warna penanda jadwal** mengikuti CSS yang ada: slot kosong putih/border netral, **Terisi** abu muda `#EEE9ED` (`user.css:25,32,45`), **Dipilih** gelap `#2E1727` (`user.css:26,33`). Status booking memakai kelas `status-*` pada CSS yang sama.
- **Profil role:** Admin = maroon, Petugas = biru, Penyewa = hijau (mengikuti `admin.css`, `petugas.css`, `user.css`). Nama menu sidebar persis seperti di kode.

## Matriks fitur dan hak akses

| Fitur | Publik | Penyewa | Petugas | Admin | Route / endpoint utama |
|---|---|---|---|---|---|
| Registrasi akun baru | ✔ | — | — | — | `/?mode=register` → `POST /api/auth/register` |
| Login & logout | ✔ | ✔ | ✔ | ✔ | `/` → `POST /api/auth/login`, `/api/auth/logout` |
| Lihat jadwal + tarif lapangan | — | ✔ | ✔ | ✔ | `/penyewa/jadwal`, `/petugas/jadwal`, `GET /api/booking/jadwal` |
| Buat booking sendiri | — | ✔ | — | — | `/penyewa/booking/baru` → `POST /api/booking` |
| Buat booking atas nama penyewa | — | — | ✔ | — | `/petugas/booking/baru` → `user_id` di body |
| Batalkan booking sendiri | — | ✔ (hanya `menunggu_pembayaran`) | — | — | `PUT /api/booking/:id/batal` |
| Konfirmasi bayar / batalkan / selesai | — | — | ✔ | — | `PUT /api/booking/:id/{bayar,batal-petugas,selesai}` |
| Lihat bukti booking | — | ✔ (milik sendiri) | ✔ | — | `/penyewa/booking/:id/bukti`, `GET /api/booking/:id/bukti` |
| Kelola jenis lapangan (CRUD) | — | — | — | ✔ | `/admin/jenis-lapangan`, `GET/POST/PUT/DELETE /api/jenis-lapangan` |
| Kelola lapangan + gambar (CRUD) | — | — | — | ✔ | `/admin/lapangan`, `POST/PUT /api/lapangan` (multipart `gambar`) |
| Kelola tarif weekday/weekend × lampu (CRUD) | — | — | — | ✔ | `/admin/tarif`, `/api/tarif` |
| Kelola pengguna (CRUD, status, password) | — | — | — | ✔ | `/admin/pengguna`, `/api/users` |
| Rekap pendapatan per lapangan + ekspor Excel | — | — | — | ✔ | `/admin/rekap-pendapatan`, `/api/laporan/pendapatan[/export]` |
| Audit log (pencarian + urutan + halaman) | — | — | — | ✔ | `/admin/audit-log`, `GET /api/audit-log` |

Kontrol akses tidak hanya di frontend: setiap grup endpoint backend memakai `authenticate` + `authorize(...)` (`backend/middleware/authMiddleware.js`, `backend/routes/*.js`).

---

## A. Login / Register — Frame `AUTH-01` dan `AUTH-02`

File: `frontend/src/view/auth/AuthView.vue`. Frame `AUTH-02` adalah mode `?mode=register`.

```
+--------------------------------------------------------------------------+
| [STRYNA logo]                                    [Masuk]  [Daftar]        |
+-----------------------------+--------------------------------------------+
|                             |                                            |
|   Ilustrasi lapangan        |   Masuk ke STRYNA                          |
|   + tagline penyewaan       |   ----------------------------------------  |
|   lapangan                  |   Email atau username                      |
|                             |   [ user@email.com                     ]   |
|   (hero image, tidak        |   Password                                |
|    dipakai sebagai input)   |   [ ••••••••••                        ]   |
|                             |   [        Masuk (primary)           ]   |
|                             |   Belum punya akun? [Daftar di sini]      |
|                             |   [alert error sukses di atas form]       |
+-----------------------------+--------------------------------------------+
```

```
AUTH-02 (register): ganti judul menjadi "Buat akun penyewa", tambahkan:
   Nama lengkap        [ ______________________ ]
   No. HP (opsional)   [ ______________________ ]
   Email               [ user@email.com        ]
   Password            [ min. 8 karakter       ]
   Konfirmasi password [ ______________________ ]
   [ Daftar ]   → sukses kembali ke mode login dengan email terisi
```

Catatan Figma: satu komponen `AuthShell` dengan dua variant (`login`, `register`); alert memakai komponen `Alert` variant `error`/`success`.

---

## B. Admin Dashboard — Frame `ADM-01`

File: `frontend/src/view/admin/AdminDashboard.vue`, sidebar: `AdminSidebar.vue`.

```
+----------------+---------------------------------------------------------------+
| STRYNA         | Admin / Dashboard                    [Admin STRYNA ▾]         |
| -------------- | ------------------------------------------------------------- |
| Dashboard      | Ringkasan STRYNA                                             |
| Data lapangan  | [ periode tanggal mulai ] [ tanggal selesai ] [ Muat ulang ]  |
| Jenis lapangan | +------------+ +------------+ +------------+ +------------+   |
| Tarif lapangan | | Total      | | Lapangan   | | Pengguna   | | Pendapatan |   |
| Data pengguna  | | pendapatan | | aktif      | | terdaftar  | | periode ini|   |
| Rekap pendap.  | | Rp ...     | | 3          | | 4          | | Rp ...     |   |
| Audit log      | +------------+ +------------+ +------------+ +------------+   |
| [ Keluar ]     | +-----------------------------------------------------------+ |
|                | | Tabel ringkas: Lapangan | Jenis | Status | Tarif termurah | |
|                | +-----------------------------------------------------------+ |
+----------------+---------------------------------------------------------------+
```

Panah navigasi: tiap kartu/baris bisa menuju halaman terkait; menu sidebar persis: Dashboard, Data lapangan, Jenis lapangan, Tarif lapangan, Data pengguna, Rekap pendapatan, Audit log.

---

## C. Admin — Data lapangan — Frame `ADM-02` + `ADM-02F`

File: `frontend/src/view/admin/AdminFields.vue`, form `AdminFieldForm.vue`, modal `AdminModal.vue`.

```
Admin / Data lapangan
[ + Tambah lapangan ]                                     [ Muat ulang ]
+---------------------------------------------------------------------------+
| Foto | Nama lapangan | Jenis | Jam buka–tutup | Mulai lampu | Status | Aksi |
| [img]| STRYNA Futsal | Futsal| 08:00–23:00    | 17:00       | aktif  | Edit Hapus |
| [img]| STRYNA Badminton Court ...                                            |
| [img]| STRYNA Mini Soccer ...                                                |
+---------------------------------------------------------------------------+

ADM-02F (modal form):
+-----------------------------------------------------+
| Tambah /Edit lapangan                               |
| Nama            [ STRYNA Futsal Arena           ]  |
| Jenis lapangan  [ Futsal ▾ ]                       |
| Jam buka        [ 08:00 ]  Jam tutup [ 23:00 ]     |
| Jam mulai lampu [ 17:00 ]                          |
| Status          [ aktif ▾ ]                        |
| Deskripsi       [ ______________________________ ] |
| Gambar          [ Pilih file JPG/PNG/WEBP, maks 5 MB ]  ← wajib saat tambah |
| Preview gambar  [ 200x120 ]                        |
|                          [ Batal ] [ Simpan ]      |
+-----------------------------------------------------+
```

Validasi yang perlu ditampilkan di wireframe (dari `lapanganController.js:22-73`): semua field wajib, format jam `HH:MM`, jam tutup > jam buka, jam lampu di dalam rentang operasional. Gambar diunggah sebagai `FormData` field `gambar`.

---

## D. Admin — Jenis lapangan & Tarif — Frame `ADM-03`, `ADM-04`

File: `frontend/src/view/admin/AdminFieldTypes.vue`, `AdminTariffs.vue`.

```
ADM-03 Admin / Jenis lapangan
[ + Tambah jenis ]
+------------------+----------------------------+--------------------+
| Nama             | Deskripsi                  | Aksi              |
| Sepak Bola       | Lapangan sepak bola        | Edit | Hapus      |
| Mini Soccer      | ...                        |                    |
| Futsal / Voli / Tennis / Padel / Badminton    | (7 data dari seed) |
+------------------+----------------------------+--------------------+

ADM-04 Admin / Tarif lapangan
[ + Tambah tarif ]                 [ Filter lapangan: (semua) ▾ ]
+--------------------+--------------+-------------+------------------+-------+
| Lapangan           | Tipe hari    | Pakai lampu | Harga per jam    | Aksi  |
| STRYNA Futsal Arena| weekday      | Tidak       | Rp 100.000       | E | H |
| STRYNA Futsal Arena| weekday      | Ya          | Rp 130.000       | E | H |
| STRYNA Futsal Arena| weekend      | Tidak       | Rp 125.000       | E | H |
| STRYNA Futsal Arena| weekend      | Ya          | Rp 155.000       | E | H |
+--------------------+--------------+-------------+------------------+-------+
Modal: Lapangan ▾ | Tipe hari [weekday|weekend] ▾ | Lampu [0|1] ▾ | Harga per jam [__]
```

Tarif selalu 4 kombinasi per lapangan dari seed (`backend/seed.js:139-153`). Unik pada `(lapangan_id, tipe_hari, pakai_lampu)` (`database/skema.sql:69-70`).

---

## E. Admin — Data pengguna — Frame `ADM-05`

File: `frontend/src/view/admin/AdminUsers.vue`.

```
Admin / Data pengguna
[ + Tambah pengguna ]
+------+----------------+---------------+----------+---------+---------------+
| Nama | Username       | Email         | Role     | Status  | Aksi          |
| Admin STRYNA | admin   | admin@...     | admin    | Aktif   | Edit | ...   |
| Petugas STRYNA       | petugas        | petugas@... | petugas | Aktif | Edit | Nonaktif |
| Penyewa Satu| penyewa1 | penyewa1@...  | penyewa  | Aktif   | Edit | Ubah password | Hapus |
| Penyewa Dua | penyewa2 | penyewa2@...  | penyewa  | Aktif   | ... |
+------+----------------+---------------+----------+---------+---------------+
Modal tambah/edit: Nama, Username, Email, No. HP, Role [penyewa|petugas], Password
(min. 8 karakter; admin tidak bisa dibuat dari form ini — lihat userController.js:39-44)
```

Wireframe harus menampilkan tombol **Aktif/Nonaktif** (PATCH `/api/users/:id/status`) dan **Ubah password** (PATCH `/api/users/:id/password`), dengan pesan pencegahan menghapus/menonaktifkan akun sendiri (`userController.js:183-188,284-289`).

---

## F. Admin — Rekap pendapatan — Frame `ADM-06`

File: `frontend/src/view/admin/AdminRevenue.vue`.

```
Admin / Rekap pendapatan                            [ Ekspor Excel ]
[ Tanggal mulai 2026-11-01 ] [ Tanggal selesai 2026-11-30 ] [ Lapangan: semua ▾ ]
+---------------+---------------------+--------------------------+
| Total         | Jumlah transaksi    | Lapangan bertransaksi    |
| pendapatan    | (status dibayar/    |                          |
| Rp ...        |  selesai)           | 3                        |
+---------------+---------------------+--------------------------+
+--------------------------------------------------------------+
| Rekap per lapangan                                           |
| Lapangan | Jenis | Jumlah transaksi | Total pendapatan       |
| Futsal   | Futsal| 2                | Rp 310.000             |
+--------------------------------------------------------------+
+--------------------------------------------------------------+
| Detail transaksi: Kode | Penyewa | Lapangan | Tanggal | Jam | Durasi | Total | Status |
+--------------------------------------------------------------+
```

Tombol **Ekspor Excel** mengunduh file `.xlsx` dari `GET /api/laporan/pendapatan/export` dengan header yang sama seperti filter (`AdminRevenue.vue:64-79`, `adminService.ts:303-315`). Aksi ekspor menulis audit `EXPORT_LAPORAN`.

---

## G. Admin — Audit log — Frame `ADM-07`

File: `frontend/src/view/admin/AdminAuditLog.vue`.

```
Admin / Audit log                                              [ Muat ulang ]
+--------------------------------------------------------------------------+
| [Cari pengguna / detail / kode booking...] [Aksi: semua ▾]               |
| [Tanggal mulai] [Tanggal selesai] [Urutan: Terbaru ▾]                    |
+--------------------------------------------------------------------------+
| Waktu | Aksi | Pengguna | Detail | Kode booking | IP |
| 2026-11-29 10:12 | LOGIN | Admin STRYNA | Login berhasil | - | - |
| 2026-11-29 10:20 | BOOKING | Penyewa Satu | Membuat booking STY-... | STY-... | - |
+--------------------------------------------------------------------------+
| 1–15 dari 42 aktivitas              [1] [2] [3] [›]                       |
+--------------------------------------------------------------------------+
```

Pencarian, filter aksi/tanggal, urutan, dan halaman dikirim sebagai query parameter ke server (`getAdminAuditLogs()` di `frontend/src/view/services/adminService.ts:317-329`; parser di `backend/controllers/auditLogController.js:4-43`; SQL `LIMIT ? OFFSET ?` di `backend/models/AuditLog.js:38-59`).

---

## H. Petugas — Daftar & Detail booking — Frame `PTG-01`, `PTG-02`, `PTG-03`

File: `frontend/src/view/petugas/PetugasBookings.vue`, `PetugasBookingDetail.vue`, `PetugasBookingCreate.vue`.

```
PTG-01 Admin/Petugas / Daftar booking
[ Muat ulang ] [ + Booking penyewa ]
+---------------+------------------+-----------------+---------------+
| Booking hari  | Menunggu         | Booking aktif   | Booking tercatat|
| ini           | pembayaran       |                 |               |
+---------------+------------------+-----------------+---------------+
| [Cari kode/penyewa/lapangan] [Status ▾] [Tanggal]                 |
+-------------------------------------------------------------------------------------+
| Kode | Penyewa | Lapangan | Tanggal & jam | Total | Status | Aksi [Detail]          |
| STY-... | Penyewa Satu | Futsal | 29 Nov, 19:00–20:00 | Rp 155.000 | Menunggu... | Detail |
+-------------------------------------------------------------------------------------+
| 1–8 dari 20 booking                        [1] [2] [3]                              |
```

```
PTG-02 Detail booking
[ Kembali ]                                              [ Muat ulang ]
[Status badge] STY-20261129-123456
+------------------------------+--------------------------------+
| Penyewa / username / no. HP  | Total pembayaran Rp ...        |
| Lapangan · jenis             | [ Konfirmasi pembayaran ]      |
| Tanggal · jam · durasi       | [ Batalkan booking ]           |
| Catatan                      | [ Tandai selesai ]             |
+------------------------------+--------------------------------+
Tombol status membuka modal konfirmasi (komponen AdminModal.vue).
Tombol hanya tersedia sesuai status booking (lihat bookingController.js:437-592).
```

```
PTG-03 Booking atas nama penyewa (/petugas/booking/baru)
[ Kembali ]
+------------------------------+--------------------------------+
| Pilih penyewa                | Jam mulai [19:00 ▾]            |
| [ Penyewa Dua ▾ ]            | Jam selesai [20:00 ▾]          |
| Lapangan [STRYNA Futsal ▾]   | Daftar slot terisi: 19:00–20:00 |
| Tanggal [2026-11-29]         | [alert] Jadwal bertabrakan ... |
|                              | Ringkasan biaya (dari tarif)   |
+------------------------------+--------------------------------+
|                                  [ Simpan booking ]           |
```

---

## I. Penyewa — Jadwal harian & mingguan — Frame `PEN-01`, `PEN-02`

File: `frontend/src/view/user/PenyewaSchedule.vue`.

```
PEN-01 (mode Harian) /penyewa/jadwal
Penyewa / Jadwal lapangan                              [ Booking saya ]
+---------------------------------------------------------------------------+
| [gambar] STRYNA Futsal Arena · Futsal                                     |
| Mulai Rp 100.000/jam · Jam 08:00–23:00 · Lampu mulai 17:00                |
| Lapangan [ STRYNA Futsal Arena ▾ ]  Tanggal [ 2026-11-29 ]                 |
+---------------------------------------------------------------------------+
| [ Harian ] [ Mingguan ]              Legend: [Kosong][Terisi][Dipilih]    |
+---------------------------------------------------------------------------+
| 08:00–09:00 | 09:00–10:00 | 10:00–11:00 | ... | 22:00–23:00               |
| Rp100.000   | Rp100.000   | Terisi       | ... | Rp130.000                 |
| (klik)      | (klik)      | (disabled)   |     | (klik)                    |
+---------------------------------------------------------------------------+
| 2026-11-29 · STRYNA Futsal Arena                                          |
| 19:00–20:00 · 1 jam · Total Rp 155.000              [ Lanjut booking > ]   |
+---------------------------------------------------------------------------+
```

```
PEN-02 (mode Mingguan) — struktur sama dengan PEN-01, tetapi:
| [‹ Minggu lalu]  29 Nov – 05 Des 2026  [Minggu depan ›] |
+-------+----------+----------+----------+----------+----------+----------+----------+
| Jam   | Sen 30   | Sel 01   | Rab 02   | Kam 03   | Jum 04   | Sab 05   | Min 06   |
| 08:00 | Rp100rb  | Rp100rb  | Terisi   | Rp100rb  | Rp100rb  | Rp125rb  | Rp125rb  |
| 17:00 | Rp130rb  | Rp130rb  | Rp130rb  | Rp130rb  | Rp130rb  | Rp155rb  | Rp155rb  |
+-------+----------+----------+----------+----------+----------+----------+----------+
Klik sel kosong → langsung ke form booking dengan query lapangan_id, tanggal, jam.
```

Aturan penting untuk Figma: satu **slot = satu jam**, label `HH:00–HH+1:00`, jam terakhir `22:00–23:00` untuk `jam_tutup = 23:00`. Marker **Terisi** berasal dari booking dengan status bukan `dibatalkan`; tarif weekend (`Rp125.000`/`Rp155.000`) mengikuti `getTipeHari()` dan `jam_mulai_lampu`.

---

## J. Form booking — Frame `PEN-03` dan `PTG-03`

File: `frontend/src/view/user/PenyewaBookingCreate.vue` (stepper 01 Pilih jadwal → 02 Rincian booking → 03 Bukti booking).

```
PEN-03 /penyewa/booking/baru
[ Kembali ke jadwal ]
01 · Pilih jadwal   02 · Rincian booking   03 · Bukti booking
+---------------------------------------------------------------+
| Detail permainan — atas nama Penyewa Satu · penyewa1          |
| Lapangan [ STRYNA Futsal Arena ▾ ]                            |
| Tanggal bermain [ 2026-11-29 ]                                |
| Jam mulai [19:00 ▾]     Jam selesai [20:00 ▾]                 |
| [alert] Jadwal ini bertabrakan dengan booking lain            |
+---------------------------------------------------------------+
| Rincian biaya                                                 |
| 19:00–20:00 (weekend, lampu)  1 jam × Rp155.000 = Rp155.000   |
| Total                                        Rp155.000        |
+---------------------------------------------------------------+
|                                   [ Simpan booking ]          |
```

Validasi UI: cek bentrok (`PenyewaBookingCreate.vue:14`) dan cek tarif (`17`) sebelum submit (`23`). Server tetap melakukan pengecekan ulang dengan transaksi; wireframe perlu menyediakan tempat untuk pesan error **409** dari server.

---

## K. Bukti booking & status — Frame `PEN-04`, `PEN-05`

File: `frontend/src/view/user/PenyewaBookingReceipt.vue`, `PenyewaBookingStatus.vue`.

```
PEN-04 /penyewa/booking/:id/bukti
Penyewa / Bukti booking                     [ Cetak / Simpan PDF ]
+---------------------------------------------------------------+
| STRYNA                BUKTI BOOKING        [status badge]     |
| STY-20261129-123456                                          |
| Dibuat 29 Nov 2026, 10.20                                    |
| Penyewa        : Penyewa Satu                                 |
| Lapangan       : STRYNA Futsal Arena · Futsal                |
| Tanggal bermain: 29 November 2026                            |
| Waktu bermain  : 19:00–20:00 WIB (1 jam)                     |
| -----------------------------------------------------------  |
| Total biaya                                  Rp 155.000       |
| "Bukti ini belum menjadi tanda lunas. Pembayaran diverifikasi |
|  oleh petugas."                                              |
+---------------------------------------------------------------+
Tombol "Cetak / Simpan PDF" saat ini memanggil window.print()
(PenyewaBookingReceipt.vue:11). Unduhan PDF server-side belum ada.
```

```
PEN-05 /penyewa/booking/:id
[ Kembali ke Booking saya ]
[status badge] Menunggu konfirmasi pembayaran
STY-... · STRYNA Futsal Arena · 29 November 2026
19:00–20:00 · 1 jam · Rp 155.000
Timeline: [✓ Booking tersimpan] [○ Pembayaran dikonfirmasi] [○ Selesai]
[ Batalkan booking ]  ← hanya tampil jika status menunggu_pembayaran
```

---

## Catatan implementasi wireframe

- Frame admin/petugas/penyewa memakai pola yang sama: `Sidebar + Topbar + Panel + Table + Pagination`. Hal ini mempercepat pembuatan komponen di Figma dan konsisten dengan kode Vue.
- Sediakan variant `StatusBadge`: `menunggu_pembayaran`, `dibayar`, `selesai`, `dibatalkan`; plus `aktif`/`nonaktif` untuk lapangan dan pengguna.
- Sediakan variant `Alert`: `error` (merah), `success` (hijau), `info` (netral). Semua alert di implementation memakai class `admin-alert`, `admin-notice`, `user-alert-info`.
- Untuk layar kecil (mobile), sidebar berubah menjadi drawer — pola ini sudah ada di `AdminSidebar.vue` (`mobileOpen`).
