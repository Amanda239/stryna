
USE stryna_db;

-- 1. TABEL USERS
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('penyewa', 'petugas', 'admin') NOT NULL DEFAULT 'penyewa',
    no_hp VARCHAR(20),
    email VARCHAR(100) UNIQUE,
    foto VARCHAR(255),
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. TABEL JENIS LAPANGAN
CREATE TABLE IF NOT EXISTS jenis_lapangan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(50) NOT NULL UNIQUE,
    deskripsi TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. TABEL LAPANGAN
CREATE TABLE IF NOT EXISTS lapangan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    jenis_id INT NOT NULL,
    gambar VARCHAR(255),
    jam_buka TIME NOT NULL,
    jam_tutup TIME NOT NULL,
    jam_mulai_lampu TIME NOT NULL,
    status ENUM('aktif', 'nonaktif') NOT NULL DEFAULT 'aktif',
    deskripsi TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_lapangan_jenis
        FOREIGN KEY (jenis_id)
        REFERENCES jenis_lapangan(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 4. TABEL TARIF
CREATE TABLE IF NOT EXISTS tarif (
    id INT AUTO_INCREMENT PRIMARY KEY,
    lapangan_id INT NOT NULL,
    tipe_hari ENUM('weekday', 'weekend') NOT NULL,
    pakai_lampu TINYINT(1) NOT NULL DEFAULT 0,
    harga_per_jam DECIMAL(12,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_tarif_lapangan
        FOREIGN KEY (lapangan_id)
        REFERENCES lapangan(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT uq_tarif
        UNIQUE (lapangan_id, tipe_hari, pakai_lampu),

    CONSTRAINT chk_harga
        CHECK (harga_per_jam >= 0)
) ENGINE=InnoDB;

-- 5. TABEL BOOKING
CREATE TABLE IF NOT EXISTS booking (
    id INT AUTO_INCREMENT PRIMARY KEY,
    kode_booking VARCHAR(30) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    lapangan_id INT NOT NULL,
    tanggal DATE NOT NULL,
    jam_mulai TIME NOT NULL,
    jam_selesai TIME NOT NULL,
    durasi_jam INT NOT NULL,
    total_biaya DECIMAL(12,2) NOT NULL,
    status ENUM(
        'menunggu_pembayaran',
        'dibayar',
        'dibatalkan',
        'selesai'
    ) NOT NULL DEFAULT 'menunggu_pembayaran',
    metode_pembayaran VARCHAR(50),
    catatan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_booking_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_booking_lapangan
        FOREIGN KEY (lapangan_id)
        REFERENCES lapangan(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT chk_booking_jam
        CHECK (jam_selesai > jam_mulai),

    CONSTRAINT chk_booking_durasi
        CHECK (durasi_jam > 0),

    CONSTRAINT chk_booking_biaya
        CHECK (total_biaya >= 0),

    INDEX idx_booking_jadwal (
        lapangan_id,
        tanggal,
        status,
        jam_mulai,
        jam_selesai
    ),

    INDEX idx_booking_user (user_id),
    INDEX idx_booking_tanggal (tanggal)
) ENGINE=InnoDB;

-- 6. TABEL AUDIT LOG
CREATE TABLE IF NOT EXISTS audit_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    aksi VARCHAR(100) NOT NULL,
    booking_id INT NULL,
    detail TEXT,
    ip_address VARCHAR(45),
    waktu TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_audit_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON UPDATE CASCADE
        ON DELETE SET NULL,

    CONSTRAINT fk_audit_booking
        FOREIGN KEY (booking_id)
        REFERENCES booking(id)
        ON UPDATE CASCADE
        ON DELETE SET NULL,

    INDEX idx_audit_waktu (waktu),
    INDEX idx_audit_user (user_id)
) ENGINE=InnoDB;
