# 03 — Panduan Presentasi dan Demonstrasi

Script ini dipakai untuk demo uji praktik: **penyewa → petugas → admin**, dilanjutkan demonstrasi booking ditolak (konflik) dan penjelasan kode. Seluruh akun di bawah berasal dari `backend/seed.js:31-60`.

---

## 0. Persiapan sebelum demo

```powershell
# Dari folder D:\Stryna
cd backend
npm install
npm run seed          # isi 7 jenis, 4 akun, 7 lapangan, 28 tarif
npm start             # backend di http://localhost:5000

# Terminal kedua
cd frontend
npm install
npm run dev           # frontend di http://localhost:5173 (proxy /api → :5000)
```

Cek cepat: buka `http://localhost:5000/api/test-db`. Jika `success: true`, database `stryna_db` sudah terhubung. Hapus `localStorage` (`stryna_token`, `stryna_user`) jika ingin mulai dari halaman login.

### Akun dummy (dari `backend/seed.js`)

| Role | Nama | Username (legacy) | Email (utama) | Password |
|---|---|---|---|---|
| Admin | Admin STRYNA | `admin` | `admin@stryna.test` | `Admin123` |
| Petugas | Petugas STRYNA | `petugas` | `petugas@stryna.test` | `Petugas123` |
| Penyewa 1 | Penyewa Satu | `penyewa1` | `penyewa1@stryna.test` | `Penyewa123` |
| Penyewa 2 | Penyewa Dua | `penyewa2` | `penyewa2@stryna.test` | `Penyewa123` |

> Narasikan: "Login memakai email sebagai identitas utama. Username lama masih diterima untuk akun seed—lihat `backend/models/User.js:23-30`. Password disimpan sebagai hash bcrypt salt 10 (`backend/seed.js:69-73`)."

Data pendukung dari seed: 7 lapangan dengan jam `08:00:00–23:00:00`, lampu mulai `17:00:00` (`seed.js:92-129`), dan tarif per lapangan: weekday 100.000 / 130.000, weekend 125.000 / 155.000 (tanpa/ dengan lampu) (`seed.js:139-153`).

---

## 1. Demo alur Penyewa (≈3 menit)

1. Buka `http://localhost:5173/` → form **Masuk**. Isi `penyewa1@stryna.test` / `Penyewa123` → klik **Masuk**. Arahkan ke `/penyewa/jadwal`.
2. Di `/penyewa/jadwal`, pilih **STRYNA Futsal Arena** dan tanggal besok (atau tanggal yang akan dipakai demo). Tunjukkan:
   - Slot per jam dari `08:00–09:00` sampai `22:00–23:00` (dari `jam_buka`/`jam_tutup`).
   - Slot kosong menampilkan harga; slot terisi abu dan tidak bisa diklik.
   - Tarif berubah mulai jam `17:00` (lampu).
   - Klik tab **Mingguan** — tampil 7 hari, klik sel kosong langsung membuka form dengan query `lapangan_id`, `tanggal`, `jam_mulai`, `jam_selesai`.
3. Kembali ke **Harian**, klik `19:00–20:00` lalu **Lanjut booking**. Di `/penyewa/booking/baru` perlihatkan rincian: weekend → `1 jam × Rp155.000` (atau weekday → `Rp130.000` karena sudah pakai lampu).
4. Klik **Simpan booking**. Arahkan ke `/penyewa/booking/<id>/bukti`: kode `STY-YYYYMMDD-xxxxxx`, status **Menunggu pembayaran**, tombol **Cetak / Simpan PDF** (dialog cetak browser; opsi "Simpan sebagai PDF").
5. Buka **Booking saya** (`/penyewa/booking`): tunjukkan pencarian, filter status, urutan, pagination, lalu buka detail `/penyewa/booking/<id>` → tombol **Batalkan booking** masih aktif. Klik untuk membatalkan; refresh halaman → status `dibatalkan`, slot di jadwal kembali kosong.
6. Jelaskan: pembatalan hanya untuk booking sendiri dan hanya saat `menunggu_pembayaran` (`bookingController.js:389-402`); aksi tercatat sebagai `BATAL`.

---

## 2. Demo alur Petugas (≈3 menit)

1. Logout penyewa, login sebagai `petugas@stryna.test` / `Petugas123` → `/petugas/booking`.
2. Tunjukkan KPI (booking hari ini, menunggu pembayaran, aktif, tercatat), pencarian, filter status/tanggal, pagination, lalu klik **Detail** pada booking yang masih `menunggu_pembayaran`.
3. Di `/petugas/booking/<id>` klik **Konfirmasi pembayaran** → modal konfirmasi → status berubah `dibayar`. Klik **Tandai selesai** → status `selesai`. Tunjukkan audit `BAYAR` dan `SELESAI` nanti di halaman admin.
4. Klik **+ Booking penyewa** → `/petugas/booking/baru`. Pilih **Penyewa Dua**, lapangan **STRYNA Futsal Arena**, tanggal besok, jam `20:00–21:00`. Simpan → halaman detail petugas. Jelaskan bahwa `user_id` diambil dari pilihan petugas, bukan dari petugas itu sendiri (`bookingController.js:213-215`).
5. Gunakan booking ini untuk mendemonstrasikan **pembatalan oleh petugas** (tombol **Batalkan booking** pada booking berstatus `menunggu_pembayaran` atau `dibayar`) atau biarkan sebagai booking aktif untuk demo konflik.

---

## 3. Demo alur Admin (≈3 menit)

1. Logout, login `admin@stryna.test` / `Admin123` → `/admin/dashboard`. Tunjukkan ringkasan pendapatan dan daftar lapangan.
2. **Jenis lapangan** (`/admin/jenis-lapangan`): tambah jenis baru misalnya `Tenis Meja` (jangan memakai nama yang sudah ada seperti `Padel`, karena seed sudah memuat 7 jenis). Edit, lalu coba hapus jenis yang masih dipakai lapangan → tampil pesan 409 "masih digunakan" (`jenisLapanganController.js:197-203`). Ini bukti foreign key dijaga.
3. **Data lapangan** (`/admin/lapangan`): tambah lapangan baru dengan gambar JPG/PNG/WEBP maks 5 MB (`uploadLapangan.js:17-37`), jam `08:00–23:00`, lampu `17:00`. Tunjukkan preview gambar di `/uploads/<nama_file>` (`server.js:35`). Edit lalu hapus lapangan yang belum dipakai booking.
4. **Tarif lapangan** (`/admin/tarif`): tambah 4 kombinasi tarif untuk lapangan baru: weekday/weekend × lampu 0/1. Coba duplikat kombinasi yang sama → 409 (`tarifController.js:137-142`, constraint `uq_tarif`).
5. **Data pengguna** (`/admin/pengguna`): tambah penyewa baru, ubah password, nonaktifkan/aktifkan. Tunjukkan pencegahan menonaktifkan akun sendiri (`userController.js:183-188`).
6. **Rekap pendapatan** (`/admin/rekap-pendapatan`): pilih rentang tanggal yang memuat booking yang sudah dibayar/selesai → tampil total dan rekap per lapangan. Klik **Ekspor Excel** → file `rekap-pendapatan-<mulai>-<selesai>.xlsx` terunduh (dua sheet: detail + rekap per lapangan; `laporanController.js:72-129`).
7. **Audit log** (`/admin/audit-log`): cari `BOOKING`, pilih aksi `LOGIN`, urutkan terlama, pindah halaman. Jelaskan filter/urutan/halaman diproses di SQL server, bukan di browser (`AuditLog.js:38-59`).

---

## 4. Demo booking ditolak (konflik) — wajib

### Skenario

1. Gunakan tanggal yang sama dengan demo penyewa, misalnya **besok**, dan lapangan **STRYNA Futsal Arena**.
2. Pastikan sudah ada booking aktif `19:00–20:00` (milik Penyewa Satu). Jika booking itu tadi dibatalkan, buat lagi lewat `/petugas/booking/baru` atas nama Penyewa Satu.
3. Login sebagai **Penyewa Dua**, buka `/penyewa/booking/baru`, pilih lapangan yang sama, tanggal sama, jam mulai `19:00`, jam selesai `21:00`.
4. Tampilkan pesan UI: **"Jadwal ini bertabrakan dengan booking lain."** (`PenyewaBookingCreate.vue:14,23`). Tombol simpan tetap ada, tetapi form menolak submit.
5. Untuk membuktikan server juga menolak (bukan hanya UI), salin token login dari `localStorage.stryna_token`, lalu kirim request langsung:

```powershell
$token = "<tempel token dari localStorage>"
$body = @{
  lapangan_id = 1
  tanggal     = "2026-12-01"   # ganti tanggal demo
  jam_mulai   = "19:00"
  jam_selesai = "21:00"
} | ConvertTo-Json

Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/booking" `
  -Headers @{ Authorization = "Bearer $token"; "Content-Type" = "application/json" } `
  -Body $body
```

Hasil: **HTTP 409**, body `{ "success": false, "message": "Jadwal lapangan sudah dibooking pada waktu tersebut." }`. Jelaskan tidak ada baris booking baru dan tidak ada event `BOOKING` baru di audit log karena transaksi di-rollback sebelum INSERT.

> `lapangan_id = 1` adalah STRYNA Futsal Arena pada seed segar. Jika ID berbeda, ambil dari response `GET /api/booking/opsi-penyewa`.

---

## 5. Penjelasan kode yang ditanya penguji

### 5.1 Pengecekan konflik

File: `backend/controllers/bookingController.js:277-300`.

```sql
SELECT id
FROM booking
WHERE lapangan_id = ?
  AND tanggal = ?
  AND status != 'dibatalkan'
  AND jam_mulai < ?      -- jam_selesai yang diminta
  AND jam_selesai > ?    -- jam_mulai yang diminta
LIMIT 1
```

- Dua kondisi terakhir adalah uji **overlap interval**: booking lama `19:00–20:00` bertabrakan dengan permintaan `19:00–21:00`, `18:00–20:30`, maupun `19:30–20:30`; tidak bertabrakan dengan `20:00–21:00`.
- Booking `dibatalkan` sengaja diabaikan sehingga slot kembali tersedia.
- Sebelum query, lapangan dikunci dengan `SELECT ... FOR UPDATE` di dalam transaksi (`bookingController.js:240-250`), sehingga dua request bersamaan tidak sama-sama lolos. Jika bentrok → `rollback` + 409 (`293-300`).

### 5.2 Perhitungan total biaya

File: `backend/controllers/bookingController.js:32-41,302-327`; tarif di `backend/models/Booking.js:92-103`.

```text
tipe_hari = weekend jika Sabtu/Minggu, selain itu weekday
untuk setiap jam dari jam_mulai sampai jam_selesai (step 60 menit):
    pakai_lampu = 1 jika jam >= jam_mulai_lampu lapangan (seed: 17:00)
    harga = tarif(lapangan_id, tipe_hari, pakai_lampu)
    total_biaya += harga
```

Contoh memakai tarif seed pada **STRYNA Futsal Arena**:

| Permintaan | Perhitungan | Total |
|---|---|---|
| Weekday `15:00–17:00` | 15:00 & 16:00 × 100.000 (tanpa lampu) | Rp 200.000 |
| Weekday `16:00–18:00` | 16:00 × 100.000 + 17:00 × 130.000 (lampu) | Rp 230.000 |
| Weekend `19:00–21:00` | 19:00 & 20:00 × 155.000 | Rp 310.000 |

Jika salah satu jam tidak punya tarif, transaksi di-rollback dengan pesan **"Tarif lapangan belum tersedia untuk jadwal tersebut."** (`317-324`). Status awal booking selalu `menunggu_pembayaran` (`Booking.js:105-128`).

### 5.3 Peta kode cepat

| Topik | File : baris |
|---|---|
| Login + audit `LOGIN` | `backend/controllers/authController.js:75-141`, `114-118` |
| Email utama / username legacy | `backend/models/User.js:23-30` |
| Hash password (seed/register/admin) | `backend/seed.js:69-73`, `authController.js:43`, `userController.js:62` |
| JWT & role check | `backend/middleware/authMiddleware.js:4-46` |
| Route booking + pembatasan role | `backend/routes/bookingRoutes.js:8-83` |
| Validasi + transaksi booking | `backend/controllers/bookingController.js:172-274` |
| Query konflik + response 409 | `backend/controllers/bookingController.js:277-300` |
| Loop tarif | `backend/controllers/bookingController.js:302-327` |
| INSERT booking + audit `BOOKING` | `backend/controllers/bookingController.js:329-359`, `backend/models/Booking.js:105-131` |
| Batal / bayar / selesai | `backend/controllers/bookingController.js:376-592` |
| Rekap per lapangan + Excel | `backend/models/Laporan.js:40-66`, `backend/controllers/laporanController.js:55-153` |
| Audit log server-side | `backend/controllers/auditLogController.js:4-43`, `backend/models/AuditLog.js:3-59` |
| Jadwal harian + mingguan (7 hari) | `frontend/src/view/user/PenyewaSchedule.vue:11,16,18-20,23-29,32` |
| Cek bentrok sisi UI | `frontend/src/view/user/PenyewaBookingCreate.vue:14,23`, `frontend/src/view/petugas/PetugasBookingCreate.vue:14,20` |
| Cetak/simpan bukti | `frontend/src/view/user/PenyewaBookingReceipt.vue:11` |
| Guard route per role | `frontend/src/router.ts:26-44,53-73` |

---

## 6. Jawaban singkat untuk pertanyaan umum penguji

- **Mengapa 6 tabel saja?** Semua kebutuhan tercakup: identitas (`users`), master (`jenis_lapangan`, `lapangan`, `tarif`), transaksi (`booking`), dan jejak aktivitas (`audit_log`). Bukti booking tidak perlu tabel baru—dibuat dari data `booking`.
- **Mengapa email jadi identitas utama?** Register mewajibkan email unik (`authController.js:19-40`); username otomatis dibuat dari bagian sebelum `@` (`User.js:32-48`). Login tetap menerima username lama supaya akun seed tidak rusak.
- **Mengapa password di-hash?** `bcryptjs` dengan salt 10 dipakai di seed, register, dan ubah password admin; tidak ada password plaintext di database.
- **Mengapa pakai transaksi + `FOR UPDATE`?** Supaya pengecekan jadwal dan INSERT booking bersifat atomik; dua penyewa yang memesan slot sama tidak keduanya berhasil.
- **Mengapa status `menunggu_pembayaran`?** Alur pembayaran diverifikasi petugas, sehingga bukti booking bukan tanda lunas; kapasitas lapangan tetap dihitung sampai booking dibatalkan.
- **Mengapa ada `LIMIT`?** `Booking.getAll`/`getByUser` membatasi 100 baris (`models/Booking.js:18,57`), `User.getAll` 200 baris (`models/User.js:88`), audit log memakai `LIMIT ? OFFSET ?` dengan batas maksimal 100 per halaman (`auditLogController.js:12`). Ini menjaga respons tetap ringan.
- **Mengapa role dicek di backend juga?** Frontend bisa dimanipulasi; `authorize("penyewa"|"petugas"|"admin")` di `authMiddleware.js:35-46` dan `router.use(...)` di setiap file route menjadi pertahanan kedua.
- **Apakah PDF sudah unduhan asli?** Belum. Tombol memanggil `window.print()` dan pengguna memilih "Simpan sebagai PDF". Unduhan PDF server-side masih **sedang diselesaikan** (lihat `docs/04-ceklis-persyaratan.md`).
- **Apakah pencarian booking diproses di server?** Baru audit log yang sepenuhnya server-side. Pencarian/urutan/halaman di daftar booking penyewa dan petugas masih diproses di browser; statusnya **sedang diselesaikan** (lihat checklist).
