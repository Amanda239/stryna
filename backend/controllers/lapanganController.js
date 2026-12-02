const { auditIp } = require("../utils/auditIp");
const Lapangan = require("../models/Lapangan");
const db = require("../config/database");
const fs = require("fs");
const path = require("path");

// Menghapus file gambar dari folder uploads
const hapusFile = (namaFile) => {
    if (!namaFile) return;

    const filePath = path.join(
        __dirname,
        "../uploads",
        path.basename(namaFile)
    );

    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
    }
};

// Validasi data lapangan
const validasiData = (data) => {
    const {
        nama,
        jenis_id,
        jam_buka,
        jam_tutup,
        jam_mulai_lampu,
        status
    } = data;

    if (
        !nama || !nama.trim() ||
        !jenis_id ||
        !jam_buka ||
        !jam_tutup ||
        !jam_mulai_lampu ||
        !status
    ) {
        return "Semua data wajib diisi.";
    }

    if (nama.trim().length > 100) {
        return "Nama lapangan maksimal 100 karakter.";
    }

    // Booking dibuat per jam (HH:00), jadi jam operasional juga kelipatan jam.
    const formatJam = /^([01]\d|2[0-3]):00$/;

    if (
        !formatJam.test(jam_buka) ||
        !formatJam.test(jam_tutup) ||
        !formatJam.test(jam_mulai_lampu)
    ) {
        return "Format jam harus HH:00 (kelipatan jam).";
    }

    if (jam_buka >= jam_tutup) {
        return "Jam tutup harus setelah jam buka.";
    }

    if (
        jam_mulai_lampu < jam_buka ||
        jam_mulai_lampu > jam_tutup
    ) {
        return "Jam mulai lampu harus berada dalam jam operasional.";
    }

    if (!["aktif", "nonaktif"].includes(status)) {
        return "Status lapangan tidak valid.";
    }

    return null;
};

// MENAMPILKAN SEMUA LAPANGAN
exports.getAll = async (req, res) => {
    try {
        const data = await Lapangan.getAll();

        res.json({
            success: true,
            message: "Data lapangan berhasil diambil.",
            data
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal mengambil data lapangan."
        });
    }
};

// MENAMPILKAN DETAIL LAPANGAN
exports.getById = async (req, res) => {
    try {
        const data = await Lapangan.getById(req.params.id);

        if (!data) {
            return res.status(404).json({
                success: false,
                message: "Lapangan tidak ditemukan."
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
            message: "Gagal mengambil detail lapangan."
        });
    }
};

// MENAMBAHKAN LAPANGAN
exports.create = async (req, res) => {
    try {
        const data = req.body;
        const errorValidasi = validasiData(data);

        if (errorValidasi) {
            if (req.file) hapusFile(req.file.filename);

            return res.status(400).json({
                success: false,
                message: errorValidasi
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Gambar lapangan wajib diunggah."
            });
        }

        const jenisValid = await Lapangan.isValidJenis(data.jenis_id);

        if (!jenisValid) {
            hapusFile(req.file.filename);

            return res.status(400).json({
                success: false,
                message: "Jenis lapangan tidak ditemukan."
            });
        }

        const id = await Lapangan.create({
            nama: data.nama.trim(),
            jenis_id: data.jenis_id,
            gambar: req.file.filename,
            jam_buka: data.jam_buka,
            jam_tutup: data.jam_tutup,
            jam_mulai_lampu: data.jam_mulai_lampu,
            status: data.status,
            deskripsi: data.deskripsi || null
        });

        await db.execute(`
            INSERT INTO audit_log (user_id, aksi, detail, ip_address)
            VALUES (?, ?, ?, ?)
        `, [
            req.user.id,
            "TAMBAH_LAPANGAN",
            `Menambahkan lapangan: ${data.nama.trim()}`,
            auditIp(req)
        ]);

        res.status(201).json({
            success: true,
            message: "Lapangan berhasil ditambahkan.",
            id
        });
    } catch (error) {
        if (req.file) hapusFile(req.file.filename);

        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal menambahkan lapangan."
        });
    }
};

// MENGEDIT LAPANGAN
exports.update = async (req, res) => {
    try {
        const id = req.params.id;
        const data = req.body;

        const lapanganLama = await Lapangan.getById(id);

        if (!lapanganLama) {
            if (req.file) hapusFile(req.file.filename);

            return res.status(404).json({
                success: false,
                message: "Lapangan tidak ditemukan."
            });
        }

        const errorValidasi = validasiData(data);

        if (errorValidasi) {
            if (req.file) hapusFile(req.file.filename);

            return res.status(400).json({
                success: false,
                message: errorValidasi
            });
        }

        const jenisValid = await Lapangan.isValidJenis(data.jenis_id);

        if (!jenisValid) {
            if (req.file) hapusFile(req.file.filename);

            return res.status(400).json({
                success: false,
                message: "Jenis lapangan tidak ditemukan."
            });
        }

        const gambarBaru = req.file
            ? req.file.filename
            : lapanganLama.gambar;

        await Lapangan.update(id, {
            nama: data.nama.trim(),
            jenis_id: data.jenis_id,
            gambar: gambarBaru,
            jam_buka: data.jam_buka,
            jam_tutup: data.jam_tutup,
            jam_mulai_lampu: data.jam_mulai_lampu,
            status: data.status,
            deskripsi: data.deskripsi || null
        });

        // Hapus gambar lama jika diganti
        if (req.file && lapanganLama.gambar) {
            hapusFile(lapanganLama.gambar);
        }

        await db.execute(`
            INSERT INTO audit_log (user_id, aksi, detail, ip_address)
            VALUES (?, ?, ?, ?)
        `, [
            req.user.id,
            "EDIT_LAPANGAN",
            `Mengubah data lapangan: ${data.nama.trim()}`,
            auditIp(req)
        ]);

        res.json({
            success: true,
            message: "Data lapangan berhasil diperbarui."
        });
    } catch (error) {
        if (req.file) hapusFile(req.file.filename);

        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal memperbarui data lapangan."
        });
    }
};

// MENGHAPUS LAPANGAN
exports.delete = async (req, res) => {
    try {
        const id = req.params.id;

        const data = await Lapangan.getById(id);

        if (!data) {
            return res.status(404).json({
                success: false,
                message: "Lapangan tidak ditemukan."
            });
        }

        await Lapangan.delete(id);

        // Hapus gambar setelah data berhasil dihapus
        hapusFile(data.gambar);

        await db.execute(`
            INSERT INTO audit_log (user_id, aksi, detail, ip_address)
            VALUES (?, ?, ?, ?)
        `, [
            req.user.id,
            "HAPUS_LAPANGAN",
            `Menghapus lapangan: ${data.nama}`,
            auditIp(req)
        ]);

        res.json({
            success: true,
            message: "Lapangan berhasil dihapus."
        });
    } catch (error) {
        console.error(error);

        if (error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                success: false,
                message: "Lapangan tidak dapat dihapus karena masih memiliki data tarif atau booking."
            });
        }

        res.status(500).json({
            success: false,
            message: "Gagal menghapus lapangan."
        });
    }
};