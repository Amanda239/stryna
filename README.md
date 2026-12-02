# STRYNA — Aplikasi Penyewaan Lapangan

Proyek uji praktik SMKN 8 Malang (XII RPL): aplikasi web sewa lapangan dengan tiga peran — **penyewa**, **petugas**, dan **admin**. Backend memakai Express + MySQL (`mysql2`), frontend memakai Vue 3 + Vite + TypeScript. Arsitektur backend dipisah menjadi `routes/` → `controllers/` → `models/` → `config/database.js`.

## Struktur singkat

```text
D:\Stryna
├─ backend/           # Express API, JWT, bcrypt, multer, ExcelJS
│  ├─ server.js       # entry point (npm start)
│  ├─ seed.js         # data dummy (npm run seed)
│  ├─ routes/         # definisi endpoint + pembatasan role
│  ├─ controllers/    # logika bisnis
│  ├─ models/         # query ke MySQL
│  ├─ middleware/     # authMiddleware.js, uploadLapangan.js
│  └─ .env            # konfigurasi lokal (DB, JWT, CORS)
├─ database/skema.sql # 6 tabel: users, jenis_lapangan, lapangan, tarif, booking, audit_log
├─ frontend/          # Vue 3 (src/view/**), router di src/router.ts
└─ docs/              # dokumentasi uji (01–04)
```

## Instalasi dan menjalankan

### 1. MySQL

Buat database lalu jalankan schema:

```powershell
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS stryna_db;"
mysql -u root -p stryna_db < database\skema.sql
```

### 2. Backend

```powershell
cd backend
npm install
```

Sesuaikan `backend/.env` dengan MySQL lokal Anda:

```dotenv
PORT=5000
CORS_ORIGIN=http://localhost:5173
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=stryna_db
DB_PORT=3306
JWT_SECRET=stryna_secret_key_2026_local
JWT_EXPIRES_IN=1d
```

Isi data dummy, lalu nyalakan server:

```powershell
npm run seed
npm start              # http://localhost:5000
```

Cek koneksi: `http://localhost:5000/api/test-db`.

### 3. Frontend

```powershell
cd frontend
npm install
npm run dev            # http://localhost:5173
```

Vite mem-proxy `/api` dan `/uploads` ke `http://localhost:5000` (`frontend/vite.config.ts:21-32`), jadi tidak perlu menulis URL backend penuh di browser.

> Node.js yang disarankan frontend: `^22.18.0 || >=24.12.0` (`frontend/package.json:30-32`).

## Akun dummy (dari `backend/seed.js`)

Login memakai **email** sebagai identitas utama; **username lama masih diterima**.

| Role | Email | Username | Password |
|---|---|---|---|
| Admin | `admin@stryna.test` | `admin` | `Admin123` |
| Petugas | `petugas@stryna.test` | `petugas` | `Petugas123` |
| Penyewa | `penyewa1@stryna.test` | `penyewa1` | `Penyewa123` |
| Penyewa | `penyewa2@stryna.test` | `penyewa2` | `Penyewa123` |

Seed juga membuat 7 jenis lapangan, 7 lapangan (jam 08:00–23:00, lampu mulai 17:00), dan 4 tarif per lapangan (weekday/weekend × tanpa/dengan lampu). Semua password tersimpan sebagai hash bcrypt.

## Rute utama

### Frontend (`http://localhost:5173`)

| Role | Rute |
|---|---|
| Publik | `/` (login), `/?mode=register` (daftar penyewa) |
| Penyewa | `/penyewa/jadwal` (harian + mingguan), `/penyewa/booking`, `/penyewa/booking/baru`, `/penyewa/booking/:id`, `/penyewa/booking/:id/bukti` |
| Petugas | `/petugas/booking`, `/petugas/booking/baru`, `/petugas/booking/:id`, `/petugas/jadwal` |
| Admin | `/admin/dashboard`, `/admin/lapangan`, `/admin/jenis-lapangan`, `/admin/tarif`, `/admin/pengguna`, `/admin/rekap-pendapatan`, `/admin/audit-log` |

Daftar lengkap ada di `frontend/src/router.ts:23-45`; akses dijaga oleh `verifySession()` dan meta `requiresAdmin/requiresPetugas/requiresPenyewa`.

### API (`http://localhost:5000/api`)

| Grup | Endpoint |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/profile` |
| Booking | `GET /booking/jadwal`, `GET /booking/opsi-penyewa`, `GET /booking/opsi-formulir`, `GET /booking`, `GET /booking/riwayat`, `POST /booking`, `PUT /booking/:id/batal`, `PUT /booking/:id/bayar`, `PUT /booking/:id/batal-petugas`, `PUT /booking/:id/selesai`, `GET /booking/:id/bukti` |
| Admin | `GET/POST/PUT/DELETE /jenis-lapangan`, `/lapangan`, `/tarif`, `/users` (+ `PATCH /users/:id/status`, `PATCH /users/:id/password`) |
| Laporan | `GET /laporan/pendapatan`, `GET /laporan/pendapatan/export` (Excel) |
| Audit | `GET /audit-log?search=&aksi=&tanggal_mulai=&tanggal_selesai=&urutan=&page=&limit=` |
| Util | `GET /` (health check), `GET /api/test-db`, file gambar di `/uploads/<nama>` |

Semua endpoint selain register dan login diverifikasi dengan header `Authorization: Bearer <token>` dan memakai pembatasan role di `backend/middleware/authMiddleware.js`.

## Dokumentasi uji

- [`docs/01-flowchart-dan-deskripsi.md`](docs/01-flowchart-dan-deskripsi.md) — alur login & booking (Mermaid), jalur konflik, event audit log.
- [`docs/02-wireframe.md`](docs/02-wireframe.md) — matriks fitur/hak akses + spesifikasi wireframe siap dibuat di Figma.
- [`docs/03-panduan-presentasi.md`](docs/03-panduan-presentasi.md) — skrip demo 3 peran, skenario booking ditolak, pointer kode, jawaban penguji.
- [`docs/04-ceklis-persyaratan.md`](docs/04-ceklis-persyaratan.md) — pemetaan persyaratan wajib dan 4 bonus opsional ke status implementasi (termasuk yang masih `sedang diselesaikan`).

> Catatan: `frontend/README.md` adalah README bawaan template Vite dan sengaja dibiarkan apa adanya.
