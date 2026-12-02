const db = require("../config/database");

const JenisLapangan = {
    // Mengambil semua jenis lapangan
    async getAll() {
        const [rows] = await db.execute(
            `SELECT * FROM jenis_lapangan
             ORDER BY nama ASC`
        );

        return rows;
    },

    // Mengambil jenis lapangan berdasarkan ID
    async getById(id) {
        const [rows] = await db.execute(
            `SELECT * FROM jenis_lapangan
             WHERE id = ?
             LIMIT 1`,
            [id]
        );

        return rows[0];
    },

    // Menambahkan jenis lapangan
    async create(data) {
        const [result] = await db.execute(
            `INSERT INTO jenis_lapangan (nama, deskripsi)
             VALUES (?, ?)`,
            [data.nama, data.deskripsi || null]
        );

        return result.insertId;
    },

    // Mengubah jenis lapangan
    async update(id, data) {
        const [result] = await db.execute(
            `UPDATE jenis_lapangan
             SET nama = ?, deskripsi = ?
             WHERE id = ?`,
            [data.nama, data.deskripsi || null, id]
        );

        return result.affectedRows;
    },

    // Menghapus jenis lapangan
    async delete(id) {
        const [result] = await db.execute(
            `DELETE FROM jenis_lapangan
             WHERE id = ?`,
            [id]
        );

        return result.affectedRows;
    },

    // Memeriksa apakah jenis masih digunakan
    async isUsed(id) {
        const [rows] = await db.execute(
            `SELECT COUNT(*) AS total
             FROM lapangan
             WHERE jenis_id = ?`,
            [id]
        );

        return rows[0].total > 0;
    }
};

module.exports = JenisLapangan;