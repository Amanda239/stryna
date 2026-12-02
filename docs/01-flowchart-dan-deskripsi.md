# 01 — Flowchart dan Deskripsi Proses

Dokumen ini berisi alur **LOGIN** dan **BOOKING** yang dipakai saat demonstrasi uji praktik. Diagram menggunakan Mermaid `flowchart TD`. Referensi file di bawah mengikuti kode yang benar-benar ada di repositori ini (backend Express + MySQL, frontend Vue 3).

---

## 1. Alur LOGIN

```mermaid
flowchart TD
    A["Pengguna membuka halaman / (AuthView.vue)"] --> B["Isi email/username + password"]
    B --> C["POST /api/auth/login"]
    C --> D{"Input kosong?"}
    D -->|Ya| E["400: Email dan password wajib diisi"]
    D -->|Tidak| F["User.findByIdentifier: mengandung @ → email, selain itu → username lama"]
    F --> G{"Akun ditemukan dan bcrypt.compare benar?"}
    G -->|Tidak| H["401: Email atau password salah"]
    G -->|Ya| I{"is_active = 1?"}
    I -->|Tidak| J["403: Akun sedang dinonaktifkan"]
    I -->|Ya| K["Buat JWT berisi id + role (JWT_EXPIRES_IN)"]
    K --> L["INSERT audit_log aksi = LOGIN (user_id, waktu otomatis)"]
    L --> M["200: token + data user"]
    M --> N["Simpan stryna_token & stryna_user di localStorage"]
    N --> O{"Role pengguna"}
    O -->|admin| P["/admin/dashboard"]
    O -->|petugas| Q["/petugas/booking"]
    O -->|penyewa| R["/penyewa/jadwal"]
    E --> S["Pesan error ditampilkan di form"]
    H --> S
    J --> S
```

**Deskripsi singkat:**

1. Form ada di `frontend/src/view/auth/AuthView.vue`; mode register diakses lewat `/?mode=register`. Request dikirim oleh `login()` di `frontend/src/view/services/authApi.ts` ke `/api/auth/login` dengan body `{ identifier, password }`.
2. Endpoint didefinisikan di `backend/routes/authRoutes.js:14` dan diproses `backend/controllers/authController.js:75-141`.
3. Email adalah identitas utama; username lama tetap diterima lewat `User.findByIdentifier()` di `backend/models/User.js:23-30`. Password diverifikasi dengan `bcrypt.compare` terhadap hash di database.
4. Akun nonaktif (`is_active = 0`) ditolak sebelum token dibuat. Token JWT ditandatangani dengan `JWT_SECRET` dari `backend/.env` dan berlaku `JWT_EXPIRES_IN` (default `1d`).
5. Setiap login sukses menulis `audit_log` dengan aksi `LOGIN` (`authController.js:114-118`). Aksi `REGISTER` ditulis di `authController.js:53-57`, `LOGOUT` di `authController.js:144-150`.
6. Frontend menyimpan sesi di `localStorage` (`frontend/src/view/services/session.ts:1-27`) dan router memverifikasi ulang role ke `/api/auth/profile` sebelum masuk halaman terlindungi (`frontend/src/router.ts:53-73`). Logout menghapus token/local data dan mencatat `LOGOUT` di backend.

---

## 2. Alur BOOKING (pilih jadwal sampai tersimpan)

```mermaid
flowchart TD
    A["Mulai: buka /penyewa/jadwal atau /petugas/jadwal"] --> B["Muat opsi lapangan + tarif"]
    B --> C["GET /api/booking/jadwal?lapangan_id&tanggal"]
    C --> D["Slot jam per jam dari jam_buka s.d. jam_tutup-1: Terisi / Kosong + tarif"]
    D --> E["Pilih jam mulai dan jam selesai (format HH:00)"]
    E --> F["POST /api/booking"]
    F --> G{"Validasi dasar lolos?"}
    G -->|Tidak| H["400: wajib diisi, tanggal ≥ hari ini, HH:00, durasi > 0"]
    G -->|Ya| I{"Role petugas?"}
    I -->|Ya| J["Ambil user_id penyewa dari body"]
    I -->|Tidak| K["user_id = req.user.id"]
    J --> L["Cek penyewa aktif di tabel users"]
    K --> M["beginTransaction + SELECT lapangan ... FOR UPDATE"]
    L --> M
    M --> N{"Lapangan aktif dan jam dalam jam_buka–jam_tutup?"}
    N -->|Tidak| O["rollback + 404/400"]
    N -->|Ya| P{"Ada booking overlap selain status dibatalkan?"}
    P -->|Ya| Q["rollback + 409: Jadwal lapangan sudah dibooking"]
    P -->|Tidak| R["Tentukan tipe_hari: weekday / weekend"]
    R --> S["Loop per jam: pakai_lampu = 1 jika jam ≥ jam_mulai_lampu"]
    S --> T{"Tarif tersedia untuk setiap jam?"}
    T -->|Tidak| U["rollback + 400: Tarif lapangan belum tersedia"]
    T -->|Ya| V["Akumulasi total_biaya + kode STY-YYYYMMDD-6digit"]
    V --> W["INSERT booking dengan status menunggu_pembayaran"]
    W --> X["INSERT audit_log aksi = BOOKING (actor, booking_id, kode booking)"]
    X --> Y["commit + 201 data booking"]
    Y --> Z["Penyewa: halaman bukti; Petugas: halaman detail booking"]
```

**Deskripsi singkat:**

1. **Tampilan jadwal.** Halaman penyewa (`frontend/src/view/user/PenyewaSchedule.vue:11,18-20,23-24,32`) membentuk slot per jam mulai `jam_buka` sampai `jam_tutup - 1 jam` Slot yang bertabrakan dengan booking non-`dibatalkan` diberi penanda **Terisi** dan tidak bisa diklik; slot kosong menampilkan estimasi harga per jam. Mode **Mingguan** memuat tujuh hari sekaligus. Petugas melihat jadwal terisi sebagai tabel di `frontend/src/view/petugas/PetugasSchedule.vue`.
2. **Form booking.** Penyewa memakai `frontend/src/view/user/PenyewaBookingCreate.vue`; petugas memakai `frontend/src/view/petugas/PetugasBookingCreate.vue` dan harus memilih penyewa. Keduanya melakukan pengecekan bentrok di sisi UI (`PenyewaBookingCreate.vue:14`, `PetugasBookingCreate.vue:14`) sebagai peringatan dini, tetapi **keputusan akhir tetap di server**.
3. **Validasi server.** `backend/controllers/bookingController.js:172-211` menolak data kosong, tanggal masa lalu, format jam selain `HH:00`, dan jam selesai yang tidak setelah jam mulai. Untuk petugas, `user_id` harus penyewa aktif (`213-238`).
4. **Transaksi dan kunci.** `bookingController.js:240-274` membuka transaksi, mengunci baris lapangan dengan `SELECT ... FOR UPDATE`, lalu memastikan jam berada di rentang operasional. Ini mencegah dua request bersamaan lolos dari pengecekan yang sama.
5. **Jalur penolakan konflik.** Query di `bookingController.js:277-300` mencari booking lain pada lapangan dan tanggal yang sama dengan `status != 'dibatalkan'` serta `jam_mulai < jam_selesai_baru AND jam_selesai > jam_mulai_baru`. Jika ditemukan, transaksi di-**rollback** dan response **409** dikirim: "Jadwal lapangan sudah dibooking pada waktu tersebut." Contoh: booking 19:00–20:00 menolak booking 19:00–21:00 maupun 19:30–20:30.
6. **Perhitungan biaya.** `getTipeHari()` (`bookingController.js:32-36`) menetapkan `weekend` untuk Sabtu/Minggu. Loop `bookingController.js:302-327` membaca tarif **per jam** melalui `Booking.getTarif()` (`backend/models/Booking.js:92-103`): `pakai_lampu = 1` mulai pada `jam_mulai_lampu` lapangan (seed: `17:00:00`). Jika ada jam tanpa tarif, transaksi di-rollback.
7. **Penyimpanan.** `Booking.create()` (`backend/models/Booking.js:105-131`) menyisipkan booking dengan status awal `menunggu_pembayaran`. Kode booking dibuat `STY-<YYYYMMDD>-<6 digit>` (`bookingController.js:5-10,329`). Audit log `BOOKING` ditulis dengan actor `req.user.id` (bukan `user_id` penyewa saat petugas yang membuat), `booking_id`, dan detail kode booking (`342-349`). Semua berada dalam satu transaksi sebelum `commit` (`351`).
8. **Lanjutan status.** Penyewa hanya bisa membatalkan booking miliknya dan hanya saat `menunggu_pembayaran` (`bookingController.js:376-433`, audit `BATAL`). Petugas dapat mengonfirmasi bayar (`437-486`, audit `BAYAR`), membatalkan (`490-539`, audit `BATAL`), dan menandai selesai (`543-592`, audit `SELESAI`). Bukti booking dibaca lewat `/api/booking/:id/bukti` (`595-633`) dengan pembatasan akses penyewa.

### Ringkasan event audit log

| Aksi | Dipicu dari | Actor | Keterangan di `detail` |
|---|---|---|---|
| `REGISTER` | `authController.js:53-57` | user baru | Pendaftaran akun penyewa |
| `LOGIN` / `LOGOUT` | `authController.js:114-118,144-150` | user login | Login/logout berhasil |
| `BOOKING` | `bookingController.js:342-349` | penyewa atau petugas | Kode booking yang dibuat |
| `BATAL` | `bookingController.js:411-418,517-524` | penyewa/petugas | Kode booking yang dibatalkan |
| `BAYAR` / `SELESAI` | `bookingController.js:464-471,570-577` | petugas | Kode booking yang diubah statusnya |
| `EXPORT_LAPORAN` | `laporanController.js:131-138` | admin | Rentang tanggal ekspor Excel |
| `TAMBAH_*`, `EDIT_*`, `HAPUS_*`, `UPDATE_USER*` | controller admin (`jenisLapanganController.js`, `lapanganController.js`, `tarifController.js`, `userController.js`) | admin | Perubahan data master/pengguna |

Kolom `waktu` pada `audit_log` diisi otomatis `CURRENT_TIMESTAMP` (`database/skema.sql:133-156`), sehingga actor dan waktu selalu tercatat. Tampilan audit log ada di `frontend/src/view/admin/AdminAuditLog.vue` dengan pencarian, urutan, dan halaman yang diproses di server (`backend/models/AuditLog.js:3-59`).
