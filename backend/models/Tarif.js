const db = require("../config/database");

const Tarif = {
    // Mengambil semua tarif beserta nama lapangan
    async getAll() {
        const [rows] = await db.execute(`
            SELECT
                t.*,
                l.nama AS lapangan_nama
            FROM tarif t
            JOIN lapangan l ON t.lapangan_id = l.id
            ORDER BY l.nama ASC, t.tipe_hari ASC, t.pakai_lampu ASC
        `);

        return rows;
    },

    // Mengambil detail tarif
    async getById(id) {
        const [rows] = await db.execute(`
            SELECT
                t.*,
                l.nama AS lapangan_nama
            FROM tarif t
            JOIN lapangan l ON t.lapangan_id = l.id
            WHERE t.id = ?
            LIMIT 1
        `, [id]);

        return rows[0];
    },

    // Menambahkan tarif
    async create(data) {
        const [result] = await db.execute(`
            INSERT INTO tarif (
                lapangan_id,
                tipe_hari,
                pakai_lampu,
                harga_per_jam
            )
            VALUES (?, ?, ?, ?)
        `, [
            data.lapangan_id,
            data.tipe_hari,
            data.pakai_lampu,
            data.harga_per_jam
        ]);

        return result.insertId;
    },

    // Mengedit tarif
    async update(id, data) {
        const [result] = await db.execute(`
            UPDATE tarif
            SET
                lapangan_id = ?,
                tipe_hari = ?,
                pakai_lampu = ?,
                harga_per_jam = ?
            WHERE id = ?
        `, [
            data.lapangan_id,
            data.tipe_hari,
            data.pakai_lampu,
            data.harga_per_jam,
            id
        ]);

        return result.affectedRows;
    },

    // Menghapus tarif
    async delete(id) {
        const [result] = await db.execute(
            "DELETE FROM tarif WHERE id = ?",
            [id]
        );

        return result.affectedRows;
    },

    // Memeriksa keberadaan lapangan
    async isValidLapangan(id) {
        const [rows] = await db.execute(
            "SELECT id FROM lapangan WHERE id = ? LIMIT 1",
            [id]
        );

        return rows.length > 0;
    }
};

module.exports = Tarif;