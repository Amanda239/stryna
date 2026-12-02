const { auditIp } = require("../utils/auditIp");
const JenisLapangan = require("../models/JenisLapangan");
const db = require("../config/database");

// MENAMPILKAN SEMUA JENIS LAPANGAN
exports.getAll = async (req, res) => {
    try {
        const data = await JenisLapangan.getAll();

        res.json({
            success: true,
            message: "Data jenis lapangan berhasil diambil.",
            data
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal mengambil data jenis lapangan."
        });
    }
};

// MENAMPILKAN DETAIL JENIS LAPANGAN
exports.getById = async (req, res) => {
    try {
        const data = await JenisLapangan.getById(req.params.id);

        if (!data) {
            return res.status(404).json({
                success: false,
                message: "Jenis lapangan tidak ditemukan."
            });
        }

        res.json({
            success: true,
            data
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal mengambil detail jenis lapangan."
        });
    }
};

// MENAMBAHKAN JENIS LAPANGAN
exports.create = async (req, res) => {
    try {
        const { nama, deskripsi } = req.body;

        if (!nama || !nama.trim()) {
            return res.status(400).json({
                success: false,
                message: "Nama jenis lapangan wajib diisi."
            });
        }

        if (nama.trim().length > 50) {
            return res.status(400).json({
                success: false,
                message: "Nama maksimal 50 karakter."
            });
        }

        const [existing] = await db.execute(
            `SELECT id FROM jenis_lapangan
             WHERE nama = ?`,
            [nama.trim()]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Jenis lapangan sudah tersedia."
            });
        }

        const id = await JenisLapangan.create({
            nama: nama.trim(),
            deskripsi
        });

        await db.execute(
            `INSERT INTO audit_log (user_id, aksi, detail, ip_address)
             VALUES (?, ?, ?, ?)`,
            [
                req.user.id,
                "TAMBAH_JENIS_LAPANGAN",
                `Menambahkan jenis lapangan: ${nama.trim()}`,
                auditIp(req)
        ]
        );

        res.status(201).json({
            success: true,
            message: "Jenis lapangan berhasil ditambahkan.",
            id
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal menambahkan jenis lapangan."
        });
    }
};

// MENGEDIT JENIS LAPANGAN
exports.update = async (req, res) => {
    try {
        const { nama, deskripsi } = req.body;
        const id = req.params.id;

        if (!nama || !nama.trim()) {
            return res.status(400).json({
                success: false,
                message: "Nama jenis lapangan wajib diisi."
            });
        }

        if (nama.trim().length > 50) {
            return res.status(400).json({
                success: false,
                message: "Nama maksimal 50 karakter."
            });
        }

        const existingData = await JenisLapangan.getById(id);

        if (!existingData) {
            return res.status(404).json({
                success: false,
                message: "Jenis lapangan tidak ditemukan."
            });
        }

        const [duplicate] = await db.execute(
            `SELECT id FROM jenis_lapangan
             WHERE nama = ? AND id != ?`,
            [nama.trim(), id]
        );

        if (duplicate.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Nama jenis lapangan sudah digunakan."
            });
        }

        await JenisLapangan.update(id, {
            nama: nama.trim(),
            deskripsi
        });

        await db.execute(
            `INSERT INTO audit_log (user_id, aksi, detail, ip_address)
             VALUES (?, ?, ?, ?)`,
            [
                req.user.id,
                "EDIT_JENIS_LAPANGAN",
                `Mengubah jenis lapangan ID ${id} menjadi ${nama.trim()}`,
                auditIp(req)
        ]
        );

        res.json({
            success: true,
            message: "Jenis lapangan berhasil diperbarui."
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal memperbarui jenis lapangan."
        });
    }
};

// MENGHAPUS JENIS LAPANGAN
exports.delete = async (req, res) => {
    try {
        const id = req.params.id;

        const existingData = await JenisLapangan.getById(id);

        if (!existingData) {
            return res.status(404).json({
                success: false,
                message: "Jenis lapangan tidak ditemukan."
            });
        }

        const used = await JenisLapangan.isUsed(id);

        if (used) {
            return res.status(409).json({
                success: false,
                message: "Jenis lapangan tidak dapat dihapus karena masih digunakan."
            });
        }

        await JenisLapangan.delete(id);

        await db.execute(
            `INSERT INTO audit_log (user_id, aksi, detail, ip_address)
             VALUES (?, ?, ?, ?)`,
            [
                req.user.id,
                "HAPUS_JENIS_LAPANGAN",
                `Menghapus jenis lapangan: ${existingData.nama}`,
                auditIp(req)
        ]
        );

        res.json({
            success: true,
            message: "Jenis lapangan berhasil dihapus."
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal menghapus jenis lapangan."
        });
    }
};