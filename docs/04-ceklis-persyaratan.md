# 04 — Ceklis Persyaratan Uji Praktik

Status dicek langsung dari kode di repositori ini pada **29 November 2026**. `Selesai` = benar-benar ada implementasinya; `sedang diselesaikan` = ada sebagian / baru persiapan, belum diklaim selesai.

## A. Persyaratan wajib

| No | Persyaratan | Status | Bukti implementasi | Catatan jujur |
|---|---|---|---|---|
| 1 | Tiga peran: penyewa, petugas, admin | Selesai | `database/skema.sql:10`; `backend/middleware/authMiddleware.js:35-46`; `frontend/src/router.ts:26-44` | Role ada di DB, JWT, dan guard frontend. |
| 2 | Database MySQL | Selesai | `backend/config/database.js:4-13` (mysql2 pool); `database/skema.sql` | Koneksi memakai variabel `DB_*` di `backend/.env`. |
| 3 | Pemisahan MVC: route / controller / db (model) | Selesai | `backend/routes/*.js`, `backend/controllers/*.js`, `backend/models/*.js`, `backend/config/database.js`; frontend `src/view/**` + `src/view/services/*` | `server.js:36-41,74-75` memasang semua route; entry point adalah `server.js` (`backend/index.js` kosong). |
| 4 | Flowchart + deskripsi singkat proses LOGIN | Selesai | `docs/01-flowchart-dan-deskripsi.md` bagian 1 | Mermaid `flowchart TD` + narasi + event `LOGIN`. |
| 5 | Flowchart + deskripsi singkat proses BOOKING (pilih jadwal s.d. tersimpan) | Selesai | `docs/01-flowchart-dan-deskripsi.md` bagian 2 | Termasuk jalur penolakan 409 dan audit `BOOKING`. |
| 6 | UI design: matriks fitur/hak akses | Selesai | `docs/02-wireframe.md` bagian "Matriks fitur dan hak akses" | Hak akses juga dijamin backend oleh `authorize(...)`. |
| 7 | Wireframe dibuat di Figma sebelum coding | Selesai | `docs/02-wireframe.md` (spesifikasi frame `AUTH-01` s.d. `PEN-05`) | File `.fig` disimpan langsung oleh pengguna di luar repositori; dokumen ini tetap menjadi spesifikasi frame-nya. |
| 8 | Halaman jadwal: slot per jam dari `jam_buka` sampai `jam_tutup`, penanda terisi/kosong | Selesai | `frontend/src/view/user/PenyewaSchedule.vue:11,19-20,32`; `frontend/src/view/petugas/PetugasSchedule.vue` (`hours`, `entryAt`, grid slot) | Slot `HH:00–HH+1:00`; terisi = booking status bukan `dibatalkan`; jadwal petugas juga menampilkan gambar lapangan. |
| 9 | Hanya 6 tabel: `users`, `jenis_lapangan`, `lapangan`, `tarif`, `booking`, `audit_log` | Selesai | `database/skema.sql:5,21,31,53,77,133` | Tidak ada tabel tambahan; file schema bernama `skema.sql`. |
| 10 | Seed ≥ 2 penyewa | Selesai | `backend/seed.js:46-59` | `penyewa1`, `penyewa2`. |
| 11 | Seed 1 petugas | Selesai | `backend/seed.js:39-45` | `petugas`. |
| 12 | Seed 1 admin | Selesai | `backend/seed.js:32-38` | `admin`. |
| 13 | Seed ≥ 3 lapangan | Selesai | `backend/seed.js:92-129` | 7 lapangan (Futsal, Badminton, Mini Soccer, Voli, Tennis, Padel, Sepak Bola); jam 08:00–23:00, lampu 17:00. |
| 14 | Seed 7 jenis lapangan | Selesai | `backend/seed.js:10-18` | Sepak Bola, Mini Soccer, Futsal, Voli, Tennis, Padel, Badminton. |
| 15 | Password tersimpan ter-hash | Selesai | `backend/seed.js:69-73`; `authController.js:43`; `userController.js:62,250` | `bcrypt.hash(..., 10)`; login memakai `bcrypt.compare`. |
| 16 | Register & login; email identitas utama, username legacy tetap diterima | Selesai | `backend/controllers/authController.js:7-72,75-141`; `backend/models/User.js:14-30,32-48` | Email unik & tervalidasi; username dibuat otomatis dari email saat register. |
| 17 | Logout | Selesai | `backend/routes/authRoutes.js:17`; `authController.js:144-150`; `frontend/src/view/services/session.ts:24-42` | Logout menulis audit `LOGOUT`, frontend menghapus token. |
| 18 | Admin CRUD jenis lapangan | Selesai | `backend/routes/jenisLapanganRoutes.js:15-27`; `jenisLapanganController.js:51-230`; `frontend/src/view/admin/AdminFieldTypes.vue` | Hapus ditolak saat jenis masih dipakai (409). |
| 19 | Admin CRUD lapangan dengan gambar | Selesai | `backend/routes/lapanganRoutes.js:28-34`; `lapanganController.js:121-322`; `middleware/uploadLapangan.js:4-37`; `frontend/src/view/admin/AdminFieldForm.vue` | Upload `FormData` field `gambar`, JPG/PNG/WEBP maks 5 MB; file lama dihapus saat diganti. |
| 20 | Admin CRUD tarif | Selesai | `backend/routes/tarifRoutes.js:14-18`; `tarifController.js:95-260`; `frontend/src/view/admin/AdminTariffs.vue` | Kombinasi `(lapangan_id, tipe_hari, pakai_lampu)` unik. |
| 21 | Admin CRUD user | Selesai | `backend/routes/userRoutes.js:8-15`; `userController.js:28-336`; `frontend/src/view/admin/AdminUsers.vue` | Bisa membuat akun admin; status & password bisa diubah; akun yang sedang dipakai dilindungi. |
| 22 | Tarif weekday/weekend × siang/malam | Selesai | `database/skema.sql:56-58,69-70`; `backend/seed.js:139-153`; `bookingController.js:32-36,302-327` | `pakai_lampu = 1` mulai `jam_mulai_lampu` lapangan (seed `17:00:00`), sehingga siang `<17:00` dan malam `≥17:00`; dapat diubah admin per lapangan. |
| 23 | Booking dengan durasi dan total biaya | Selesai | `bookingController.js:202-211,302-340`; `database/skema.sql:85-86` | `durasi_jam` dari selisih jam; `total_biaya` dijumlah per jam. |
| 24 | Status awal booking `menunggu_pembayaran` | Selesai | `backend/models/Booking.js:105-128`; `database/skema.sql:87-92` | Nilai status di-hardcode saat INSERT. |
| 25 | Penyewa membatalkan booking miliknya hanya saat `menunggu_pembayaran` | Selesai | `backend/controllers/bookingController.js:376-433`; `backend/routes/bookingRoutes.js:25-29` | 403 jika bukan miliknya; 400 jika status sudah berubah; audit `BATAL`. |
| 26 | Petugas membuat booking atas nama penyewa | Selesai | `bookingController.js:213-238`; `routes/bookingRoutes.js:51-55`; `frontend/src/view/petugas/PetugasBookingCreate.vue` | Petugas memilih `user_id` dari penyewa aktif. |
| 27 | Petugas mengonfirmasi pembayaran | Selesai | `bookingController.js:437-486`; `routes/bookingRoutes.js:58-62` | Hanya dari `menunggu_pembayaran`; audit `BAYAR`. |
| 28 | Petugas membatalkan booking | Selesai | `bookingController.js:490-539`; `routes/bookingRoutes.js:65-69` | Dari `menunggu_pembayaran` atau `dibayar`; audit `BATAL`. |
| 29 | Petugas menandai booking selesai | Selesai | `bookingController.js:543-592`; `routes/bookingRoutes.js:72-76` | Hanya dari `dibayar`; audit `SELESAI`. |
| 30 | Bukti booking bisa dicetak | Selesai | `frontend/src/view/user/PenyewaBookingReceipt.vue`; `frontend/src/view/petugas/PetugasBookingDetail.vue`; `bookingController.js:595-633` | Cetak via browser dan unduh PDF asli; akses penyewa dibatasi ke booking miliknya. |
| 31 | Admin rekap pendapatan per lapangan | Selesai | `backend/models/Laporan.js:40-66`; `laporanController.js:14-53`; `frontend/src/view/admin/AdminRevenue.vue` | Hanya booking `dibayar`/`selesai` yang dihitung. |
| 32 | Ekspor rekap ke Excel | Selesai | `backend/controllers/laporanController.js:55-153` (ExcelJS, 2 sheet); `adminService.ts:303-315`; `AdminRevenue.vue:64-79` | File `.xlsx` benar-benar diunduh; audit `EXPORT_LAPORAN`. |
| 33 | Audit log login/booking/bayar/batal/ekspor dengan actor & waktu | Selesai | `authController.js`, `bookingController.js`, `laporanController.js`, `backend/utils/auditIp.js`; `database/skema.sql:133-156` | Actor = `user_id`, waktu = `CURRENT_TIMESTAMP`, `ip_address` diisi otomatis dari request (termasuk `x-forwarded-for`). |
| 34 | `LIMIT` pada daftar booking dan audit log | Selesai | `backend/models/Booking.js` (`LIMIT ? OFFSET ?` + batas maks 100); `backend/models/AuditLog.js:56` (`LIMIT ? OFFSET ?`) | Daftar booking petugas dipaginasi di server; riwayat penyewa tetap dibatasi 100. |
| 35 | Panduan presentasi: demo 3 peran, konflik, penjelasan kode, tanya jawab | Selesai | `docs/03-panduan-presentasi.md` bagian 0–6 | Memuat akun dummy persis dari `backend/seed.js:31-60` dan contoh request 409. |
| 36 | README proyek | Selesai | `README.md` | Tidak ada README root sebelumnya; file dibuat baru. `frontend/README.md` bawaan template **tidak diubah**. |

## B. Bonus opsional

| No | Bonus | Status | Bukti implementasi | Catatan jujur |
|---|---|---|---|---|
| B1 | Pencarian + urutan + paginasi pada daftar **booking** dan **audit log** | Selesai | Audit log: `frontend/src/view/admin/AdminAuditLog.vue`; booking petugas: `frontend/src/view/petugas/PetugasBookings.vue` (`filters`, `sortOptions`, `goPage`); booking penyewa: `PenyewaBookings.vue` | Daftar booking petugas dan audit log punya pencarian, urutan, dan halaman; riwayat penyewa punya cari/urutan/halaman di browser. |
| B2 | Pemrosesan **server-side** untuk pencarian/urutan/paginasi tersebut | Selesai | Audit log: `backend/controllers/auditLogController.js` + `models/AuditLog.js`; booking: `backend/controllers/bookingController.js` (`getAll`) + `models/Booking.js` (`getAll`, `countAll`) | Endpoint `/api/booking` menerima `search`, `status`, `tanggal`, `sort`, `urutan`, `page`, `limit`; kolom urutan dibatasi whitelist. |
| B3 | Jadwal mingguan 7 hari | Selesai | `frontend/src/view/user/PenyewaSchedule.vue`; `frontend/src/view/petugas/PetugasSchedule.vue` (`weekDays`, `loadWeek`) | Kedua peran punya mode "Mingguan" 7 hari dengan navigasi minggu lalu/depan. |
| B4 | Unduhan PDF asli untuk bukti booking | Selesai | `frontend/src/view/services/receiptPdf.ts` (jsPDF); dipakai di `PenyewaBookingReceipt.vue` dan `PetugasBookingDetail.vue` | File `.pdf` benar-benar diunduh; `window.print()` tetap tersedia. |

## C. Ringkasan kondisi saat ini

- **Seluruh persyaratan wajib fungsional sudah terpenuhi.** Wireframe Figma berada langsung di pengguna; spesifikasi frame-nya tetap tersedia di `docs/02-wireframe.md`.
- **Empat bonus opsional sudah terpenuhi:** pencarian/urutan/paginasi, pemrosesan server-side, jadwal mingguan 7 hari, dan unduhan PDF asli.
- Kolom `ip_address` pada audit log kini diisi otomatis untuk seluruh event (login, register, logout, booking, bayar, batal, selesai, CRUD admin, dan ekspor laporan).
- Pembaruan kode menyentuh `backend/**` dan `frontend/src/**` (PDF, server-side booking, admin, jadwal petugas, dashboard, audit IP); status di atas sudah disesuaikan.
