const { auditIp } = require("../utils/auditIp");
const Tarif = require("../models/Tarif");
const db = require("../config/database");

// Validasi data tarif
const validasiTarif = (data) => {
    const {
        lapangan_id,
        tipe_hari,
        pakai_lampu,
        harga_per_jam
    } = data;

    if (
        !lapangan_id ||
        !tipe_hari ||
        pakai_lampu === undefined ||
        pakai_lampu === "" ||
        harga_per_jam === undefined ||
        harga_per_jam === ""
    ) {
        return "Semua data tarif wajib diisi.";
    }

    if (!Number.isInteger(Number(lapangan_id)) || Number(lapangan_id) <= 0) {
        return "ID lapangan tidak valid.";
    }

    if (!["weekday", "weekend"].includes(tipe_hari)) {
        return "Tipe hari harus weekday atau weekend.";
    }

    if (!["0", "1"].includes(String(pakai_lampu))) {
        return "Penggunaan lampu harus 0 atau 1.";
    }

    const harga = Number(harga_per_jam);

    if (!Number.isFinite(harga) || harga < 0) {
        return "Harga tarif harus berupa angka dan tidak boleh negatif.";
    }

    if (!/^\d+(\.\d{1,2})?$/.test(String(harga_per_jam))) {
        return "Harga maksimal memiliki dua angka di belakang koma.";
    }

    return null;
};

// MENAMPILKAN SEMUA TARIF
exports.getAll = async (req, res) => {
    try {
        const data = await Tarif.getAll();

        res.json({
            success: true,
            message: "Data tarif berhasil diambil.",
            data
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Gagal mengambil data tarif."
        });
    }
};

// MENAMPILKAN DETAIL TARIF
exports.getById = async (req, res) => {
    try {
        const data = await Tarif.getById(req.params.id);

        if (!data) {
            return res.status(404).json({
                success: false,
                message: "Tarif tidak ditemukan."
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
            message: "Gagal mengambil detail tarif."
        });
    }
};

// MENAMBAHKAN TARIF
exports.create = async (req, res) => {
    try {
        const data = req.body;

        const errorValidasi = validasiTarif(data);

        if (errorValidasi) {
            return res.status(400).json({
                success: false,
                message: errorValidasi
            });
        }

        const lapanganValid = await Tarif.isValidLapangan(data.lapangan_id);

        if (!lapanganValid) {
            return res.status(404).json({
                success: false,
                message: "Lapangan tidak ditemukan."
            });
        }

        const id = await Tarif.create(data);

        await db.execute(`
            INSERT INTO audit_log (user_id, aksi, detail, ip_address)
            VALUES (?, ?, ?, ?)
        `, [
            req.user.id,
            "TAMBAH_TARIF",
            `Menambahkan tarif untuk lapangan ID ${data.lapangan_id}, ${data.tipe_hari}, lampu ${data.pakai_lampu}`,
            auditIp(req)
        ]);

        res.status(201).json({
            success: true,
            message: "Tarif berhasil ditambahkan.",
            id
        });
    } catch (error) {
        console.error(error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Kombinasi tarif untuk lapangan tersebut sudah tersedia."
            });
        }

        res.status(500).json({
            success: false,
            message: "Gagal menambahkan tarif."
        });
    }
};

// MENGEDIT TARIF
exports.update = async (req, res) => {
    try {
        const id = req.params.id;
        const data = req.body;

        const tarifLama = await Tarif.getById(id);

        if (!tarifLama) {
            return res.status(404).json({
                success: false,
                message: "Tarif tidak ditemukan."
            });
        }

        const errorValidasi = validasiTarif(data);

        if (errorValidasi) {
            return res.status(400).json({
                success: false,
                message: errorValidasi
            });
        }

        const lapanganValid = await Tarif.isValidLapangan(data.lapangan_id);

        if (!lapanganValid) {
            return res.status(404).json({
                success: false,
                message: "Lapangan tidak ditemukan."
            });
        }

        await Tarif.update(id, data);

        await db.execute(`
            INSERT INTO audit_log (user_id, aksi, detail, ip_address)
            VALUES (?, ?, ?, ?)
        `, [
            req.user.id,
            "EDIT_TARIF",
            `Mengubah tarif ID ${id} untuk lapangan ID ${data.lapangan_id}`,
            auditIp(req)
        ]);

        res.json({
            success: true,
            message: "Tarif berhasil diperbarui."
        });
    } catch (error) {
        console.error(error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Kombinasi tarif tersebut sudah digunakan."
            });
        }

        res.status(500).json({
            success: false,
            message: "Gagal memperbarui tarif."
        });
    }
};

// MENGHAPUS TARIF
exports.delete = async (req, res) => {
    try {
        const id = req.params.id;

        const data = await Tarif.getById(id);

        if (!data) {
            return res.status(404).json({
                success: false,
                message: "Tarif tidak ditemukan."
            });
        }

        await Tarif.delete(id);

        await db.execute(`
            INSERT INTO audit_log (user_id, aksi, detail, ip_address)
            VALUES (?, ?, ?, ?)
        `, [
            req.user.id,
            "HAPUS_TARIF",
            `Menghapus tarif ID ${id} untuk lapangan ${data.lapangan_nama}`,
            auditIp(req)
        ]);

        res.json({
            success: true,
            message: "Tarif berhasil dihapus."
        });
    } catch (error) {
        console.error(error);

        if (error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                success: false,
                message: "Tarif tidak dapat dihapus karena masih digunakan."
            });
        }

        res.status(500).json({
            success: false,
            message: "Gagal menghapus tarif."
        });
    }
};