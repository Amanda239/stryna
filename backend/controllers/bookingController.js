const { auditIp } = require("../utils/auditIp");

const db = require("../config/database");
const Booking = require("../models/Booking");

function buatKodeBooking() {
    const tanggal = tanggalHariIni().replace(/-/g, "");
    const angka = Math.floor(100000 + Math.random() * 900000);

    return `STY-${tanggal}-${angka}`;
}

function validasiTanggal(tanggal) {
    if (typeof tanggal !== "string") return false;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
        return false;
    }

    const date = new Date(`${tanggal}T12:00:00`);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === tanggal;
}

function tanggalHariIni() {
    const now = new Date();
    const lokal = new Date(now.getTime() - now.getTimezoneOffset() * 60000);

    return lokal.toISOString().slice(0, 10);
}

function getTipeHari(tanggal) {
    const hari = new Date(`${tanggal}T12:00:00`).getDay();

    return hari === 0 || hari === 6 ? "weekend" : "weekday";
}

function keMenit(jam) {
    const [hour, minute] = jam.slice(0, 5).split(":").map(Number);
    return hour * 60 + minute;
}

function formatJam(jam) {
    return jam.slice(0, 5);
}

function buatJamDatabase(jam) {
    return `${jam}:00`;
}

exports.getAll = async (req, res) => {
    try {
        // Pencarian, urutan, dan halaman diproses di server supaya daftar
        // booking tidak dibatasi oleh jumlah data yang dikirim ke browser.
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
        const filters = {
            search: String(req.query.search || "").trim().slice(0, 100),
            status: String(req.query.status || ""),
            tanggal: validasiTanggal(req.query.tanggal) ? req.query.tanggal : "",
            sort: String(req.query.sort || "created_at"),
            urutan: String(req.query.urutan || "desc"),
            limit,
            offset: (page - 1) * limit
        };

        const [data, total, statistik] = await Promise.all([
            Booking.getAll(filters),
            Booking.countAll(filters),
            db.query(`
                SELECT
                    SUM(CASE WHEN DATE(tanggal) = ? THEN 1 ELSE 0 END) AS hari_ini,
                    SUM(CASE WHEN status = 'menunggu_pembayaran' THEN 1 ELSE 0 END) AS menunggu,
                    SUM(CASE WHEN status IN ('menunggu_pembayaran', 'dibayar') THEN 1 ELSE 0 END) AS aktif
                FROM booking
            `, [tanggalHariIni()])
        ]);

        const ringkasan = statistik[0] || {};

        res.json({
            success: true,
            data,
            meta: {
                total: Number(total),
                page,
                limit,
                total_pages: Math.max(1, Math.ceil(Number(total) / limit)),
                statistik: {
                    hari_ini: Number(ringkasan.hari_ini) || 0,
                    menunggu: Number(ringkasan.menunggu) || 0,
                    aktif: Number(ringkasan.aktif) || 0
                }
            }
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal mengambil data booking."
        });
    }
};

// Pilihan untuk formulir booking petugas, dibatasi pada penyewa aktif dan lapangan aktif.
exports.getStaffFormOptions = async (_req, res) => {
    try {
        const [penyewa] = await db.query(`
            SELECT id, nama, username, no_hp
            FROM users
            WHERE role = 'penyewa' AND is_active = 1
            ORDER BY nama ASC
        `);
        const [lapangan] = await db.query(`
            SELECT id, nama, gambar, jam_buka, jam_tutup
            FROM lapangan
            WHERE status = 'aktif'
            ORDER BY nama ASC
        `);
        res.json({ success: true, data: { penyewa, lapangan } });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Gagal mengambil pilihan formulir booking." });
    }
};

// Opsi publik untuk penyewa: hanya lapangan aktif beserta informasi tarifnya.
exports.getTenantFormOptions = async (_req, res) => {
    try {
        const [lapangan] = await db.query(`
            SELECT l.id, l.nama, l.jenis_id, l.gambar, l.jam_buka, l.jam_tutup,
                   l.jam_mulai_lampu, l.deskripsi, j.nama AS jenis_nama
            FROM lapangan l
            JOIN jenis_lapangan j ON j.id = l.jenis_id
            WHERE l.status = 'aktif'
            ORDER BY l.nama ASC
        `);
        const [tarif] = await db.query(`
            SELECT t.lapangan_id, t.tipe_hari, t.pakai_lampu, t.harga_per_jam
            FROM tarif t
            JOIN lapangan l ON l.id = t.lapangan_id
            WHERE l.status = 'aktif'
            ORDER BY t.lapangan_id, t.tipe_hari, t.pakai_lampu
        `);
        res.json({ success: true, data: { lapangan, tarif } });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Gagal mengambil jadwal dan tarif lapangan." });
    }
};

exports.getRiwayat = async (req, res) => {
    try {
        const data = await Booking.getByUser(req.user.id);

        res.json({
            success: true,
            data
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal mengambil riwayat booking."
        });
    }
};

exports.getJadwal = async (req, res) => {
    try {
        const { lapangan_id, tanggal } = req.query;

        if (!lapangan_id || !tanggal || !validasiTanggal(tanggal)) {
            return res.status(400).json({
                success: false,
                message: "Lapangan dan tanggal harus diisi dengan benar."
            });
        }

        const data = await Booking.getSchedule(lapangan_id, tanggal);

        res.json({
            success: true,
            data
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal mengambil jadwal lapangan."
        });
    }
};

exports.create = async (req, res) => {
    const connection = await db.getConnection();

    try {
        const {
            lapangan_id,
            tanggal,
            jam_mulai,
            jam_selesai
        } = req.body;

        if (!lapangan_id || !tanggal || !jam_mulai || !jam_selesai) {
            return res.status(400).json({
                success: false,
                message: "Semua data booking wajib diisi."
            });
        }

        if (!validasiTanggal(tanggal)) {
            return res.status(400).json({
                success: false,
                message: "Format tanggal tidak valid."
            });
        }

        if (tanggal < tanggalHariIni()) {
            return res.status(400).json({
                success: false,
                message: "Tanggal booking tidak boleh di masa lalu."
            });
        }

        const polaJam = /^([01]\d|2[0-3]):00$/;

        if (!polaJam.test(jam_mulai) || !polaJam.test(jam_selesai)) {
            return res.status(400).json({
                success: false,
                message: "Jam booking harus menggunakan format HH:00."
            });
        }

        const mulai = keMenit(jam_mulai);
        const selesai = keMenit(jam_selesai);
        const durasi = (selesai - mulai) / 60;

        if (durasi <= 0) {
            return res.status(400).json({
                success: false,
                message: "Jam selesai harus setelah jam mulai."
            });
        }

        const userId = req.user.role === "petugas"
            ? Number(req.body.user_id)
            : req.user.id;

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "Pilih penyewa terlebih dahulu."
            });
        }

        const [users] = await connection.query(`
            SELECT id
            FROM users
            WHERE id = ?
              AND role = 'penyewa'
              AND is_active = 1
            LIMIT 1
        `, [userId]);

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Data penyewa tidak ditemukan."
            });
        }

        await connection.beginTransaction();

        // Mengunci data lapangan agar dua booking bersamaan
        // untuk lapangan yang sama tidak lolos pengecekan.
        const [lapanganRows] = await connection.query(`
            SELECT *
            FROM lapangan
            WHERE id = ?
              AND status = 'aktif'
            FOR UPDATE
        `, [lapangan_id]);

        const lapangan = lapanganRows[0];

        if (!lapangan) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Lapangan tidak ditemukan atau sedang nonaktif."
            });
        }

        const jamBuka = keMenit(formatJam(lapangan.jam_buka));
        const jamTutup = keMenit(formatJam(lapangan.jam_tutup));
        const jamLampu = keMenit(formatJam(lapangan.jam_mulai_lampu));

        if (mulai < jamBuka || selesai > jamTutup) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Booking berada di luar jam operasional lapangan."
            });
        }

        // Cek bentrok dengan booking lain.
        const [bentrok] = await connection.query(`
            SELECT id
            FROM booking
            WHERE lapangan_id = ?
              AND tanggal = ?
              AND status != 'dibatalkan'
              AND jam_mulai < ?
              AND jam_selesai > ?
            LIMIT 1
        `, [
            lapangan_id,
            tanggal,
            buatJamDatabase(jam_selesai),
            buatJamDatabase(jam_mulai)
        ]);

        if (bentrok.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: "Jadwal lapangan sudah dibooking pada waktu tersebut."
            });
        }

        const tipeHari = getTipeHari(tanggal);
        let totalBiaya = 0;

        // Hitung tarif setiap jam. Tarif lampu mulai berlaku
        // pada jam yang sama dengan jam mulai lampu lapangan.
        for (let jam = mulai; jam < selesai; jam += 60) {
            const pakaiLampu = jam >= jamLampu ? 1 : 0;

            const tarif = await Booking.getTarif(
                connection,
                lapangan_id,
                tipeHari,
                pakaiLampu
            );

            if (!tarif) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "Tarif lapangan belum tersedia untuk jadwal tersebut."
                });
            }

            totalBiaya += Number(tarif.harga_per_jam);
        }

        const kodeBooking = buatKodeBooking();

        const bookingId = await Booking.create(connection, {
            kode_booking: kodeBooking,
            user_id: userId,
            lapangan_id,
            tanggal,
            jam_mulai: buatJamDatabase(jam_mulai),
            jam_selesai: buatJamDatabase(jam_selesai),
            durasi_jam: durasi,
            total_biaya: totalBiaya
        });

        await connection.query(`
            INSERT INTO audit_log (user_id, aksi, booking_id, detail, ip_address)
            VALUES (?, 'BOOKING', ?, ?, ?)
        `, [
            req.user.id,
            bookingId,
            `Membuat booking ${kodeBooking}`,
            auditIp(req)
        ]);

        await connection.commit();

        const data = await Booking.getById(bookingId);

        res.status(201).json({
            success: true,
            message: "Booking berhasil dibuat.",
            data
        });

    } catch (error) {
        await connection.rollback();
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Terjadi kesalahan saat membuat booking."
        });
    } finally {
        connection.release();
    }
};


// Penyewa membatalkan booking miliknya
exports.cancelOwn = async (req, res) => {
    try {
        const { id } = req.params;

        const booking = await Booking.getById(id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking tidak ditemukan."
            });
        }

        if (Number(booking.user_id) !== Number(req.user.id)) {
            return res.status(403).json({
                success: false,
                message: "Kamu tidak memiliki akses ke booking ini."
            });
        }

        const [result] = await db.query(`
            UPDATE booking
            SET status = 'dibatalkan'
            WHERE id = ?
              AND user_id = ?
              AND status = 'menunggu_pembayaran'
        `, [id, req.user.id]);

        if (result.affectedRows === 0) {
            return res.status(400).json({
                success: false,
                message: "Booking tidak dapat dibatalkan karena statusnya sudah berubah."
            });
        }

        await db.query(`
            INSERT INTO audit_log (user_id, aksi, booking_id, detail, ip_address)
            VALUES (?, 'BATAL', ?, ?, ?)
        `, [
            req.user.id,
            id,
            `Penyewa membatalkan booking ${booking.kode_booking}`,
            auditIp(req)
        ]);

        res.json({
            success: true,
            message: "Booking berhasil dibatalkan."
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal membatalkan booking."
        });
    }
};


// Petugas mengonfirmasi pembayaran
exports.confirmPayment = async (req, res) => {
    try {
        const { id } = req.params;

        const booking = await Booking.getById(id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking tidak ditemukan."
            });
        }

        const [result] = await db.query(`
            UPDATE booking
            SET status = 'dibayar'
            WHERE id = ?
              AND status = 'menunggu_pembayaran'
        `, [id]);

        if (result.affectedRows === 0) {
            return res.status(400).json({
                success: false,
                message: "Pembayaran tidak dapat dikonfirmasi. Periksa status booking."
            });
        }

        await db.query(`
            INSERT INTO audit_log (user_id, aksi, booking_id, detail, ip_address)
            VALUES (?, 'BAYAR', ?, ?, ?)
        `, [
            req.user.id,
            id,
            `Petugas mengonfirmasi pembayaran ${booking.kode_booking}`,
            auditIp(req)
        ]);

        res.json({
            success: true,
            message: "Pembayaran berhasil dikonfirmasi."
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal mengonfirmasi pembayaran."
        });
    }
};


// Petugas membatalkan booking
exports.cancelByStaff = async (req, res) => {
    try {
        const { id } = req.params;

        const booking = await Booking.getById(id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking tidak ditemukan."
            });
        }

        const [result] = await db.query(`
            UPDATE booking
            SET status = 'dibatalkan'
            WHERE id = ?
              AND status IN ('menunggu_pembayaran', 'dibayar')
        `, [id]);

        if (result.affectedRows === 0) {
            return res.status(400).json({
                success: false,
                message: "Booking tidak dapat dibatalkan."
            });
        }

        await db.query(`
            INSERT INTO audit_log (user_id, aksi, booking_id, detail, ip_address)
            VALUES (?, 'BATAL', ?, ?, ?)
        `, [
            req.user.id,
            id,
            `Petugas membatalkan booking ${booking.kode_booking}`,
            auditIp(req)
        ]);

        res.json({
            success: true,
            message: "Booking berhasil dibatalkan oleh petugas."
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal membatalkan booking."
        });
    }
};


// Petugas menandai booking selesai
exports.completeBooking = async (req, res) => {
    try {
        const { id } = req.params;

        const booking = await Booking.getById(id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking tidak ditemukan."
            });
        }

        const [result] = await db.query(`
            UPDATE booking
            SET status = 'selesai'
            WHERE id = ?
              AND status = 'dibayar'
        `, [id]);

        if (result.affectedRows === 0) {
            return res.status(400).json({
                success: false,
                message: "Hanya booking yang sudah dibayar yang dapat diselesaikan."
            });
        }

        await db.query(`
            INSERT INTO audit_log (user_id, aksi, booking_id, detail, ip_address)
            VALUES (?, 'SELESAI', ?, ?, ?)
        `, [
            req.user.id,
            id,
            `Petugas menyelesaikan booking ${booking.kode_booking}`,
            auditIp(req)
        ]);

        res.json({
            success: true,
            message: "Booking berhasil ditandai selesai."
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal menyelesaikan booking."
        });
    }
};

// Melihat bukti booking
exports.getBukti = async (req, res) => {
    try {
        const { id } = req.params;

        const booking = await Booking.getById(id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking tidak ditemukan."
            });
        }

        // Penyewa hanya boleh melihat bukti booking miliknya.
        if (
            req.user.role === "penyewa" &&
            Number(booking.user_id) !== Number(req.user.id)
        ) {
            return res.status(403).json({
                success: false,
                message: "Kamu tidak memiliki akses ke bukti booking ini."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Bukti booking berhasil ditampilkan.",
            data: booking
        });

    } catch (error) {
        console.error("Get bukti booking error:", error);

        return res.status(500).json({
            success: false,
            message: "Gagal mengambil bukti booking."
        });
    }
};
