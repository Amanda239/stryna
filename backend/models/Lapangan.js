const db = require("../config/database");

const Lapangan = {
    // Mengambil semua data lapangan
    async getAll() {
        const [rows] = await db.execute(`
            SELECT
                l.*,
                j.nama AS jenis_nama
            FROM lapangan l
            JOIN jenis_lapangan j ON l.jenis_id = j.id
            ORDER BY l.created_at DESC
        `);

        return rows;
    },

    // Mengambil detail lapangan
    async getById(id) {
        const [rows] = await db.execute(`
            SELECT
                l.*,
                j.nama AS jenis_nama
            FROM lapangan l
            JOIN jenis_lapangan j ON l.jenis_id = j.id
            WHERE l.id = ?
            LIMIT 1
        `, [id]);

        return rows[0];
    },

    // Menambahkan lapangan
    async create(data) {
        const [result] = await db.execute(`
            INSERT INTO lapangan (
                nama,
                jenis_id,
                gambar,
                jam_buka,
                jam_tutup,
                jam_mulai_lampu,
                status,
                deskripsi
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            data.nama,
            data.jenis_id,
            data.gambar,
            data.jam_buka,
            data.jam_tutup,
            data.jam_mulai_lampu,
            data.status,
            data.deskripsi
        ]);

        return result.insertId;
    },

    // Mengedit lapangan
    async update(id, data) {
        const [result] = await db.execute(`
            UPDATE lapangan
            SET
                nama = ?,
                jenis_id = ?,
                gambar = ?,
                jam_buka = ?,
                jam_tutup = ?,
                jam_mulai_lampu = ?,
                status = ?,
                deskripsi = ?
            WHERE id = ?
        `, [
            data.nama,
            data.jenis_id,
            data.gambar,
            data.jam_buka,
            data.jam_tutup,
            data.jam_mulai_lampu,
            data.status,
            data.deskripsi,
            id
        ]);

        return result.affectedRows;
    },

    // Menghapus lapangan
    async delete(id) {
        const [result] = await db.execute(
            "DELETE FROM lapangan WHERE id = ?",
            [id]
        );

        return result.affectedRows;
    },

    // Memeriksa apakah jenis lapangan tersedia
    async isValidJenis(jenisId) {
        const [rows] = await db.execute(
            "SELECT id FROM jenis_lapangan WHERE id = ? LIMIT 1",
            [jenisId]
        );

        return rows.length > 0;
    }
};

module.exports = Lapangan;