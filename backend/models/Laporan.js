
const db = require("../config/database");

const Laporan = {
    async getPendapatan({ tanggal_mulai, tanggal_selesai, lapangan_id }) {
        let query = `
            SELECT
                b.id,
                b.kode_booking,
                u.nama AS nama_penyewa,
                l.nama AS nama_lapangan,
                jl.nama AS jenis_lapangan,
                b.tanggal,
                b.jam_mulai,
                b.jam_selesai,
                b.durasi_jam,
                b.total_biaya,
                b.status
            FROM booking b
            JOIN users u ON b.user_id = u.id
            JOIN lapangan l ON b.lapangan_id = l.id
            JOIN jenis_lapangan jl ON l.jenis_id = jl.id
            WHERE b.status IN ('dibayar', 'selesai')
            AND b.tanggal BETWEEN ? AND ?
        `;

        const params = [tanggal_mulai, tanggal_selesai];

        if (lapangan_id) {
            query += " AND b.lapangan_id = ?";
            params.push(lapangan_id);
        }

        query += " ORDER BY b.tanggal DESC, b.jam_mulai DESC";

        const [rows] = await db.execute(query, params);
        return rows;
    },

    async getRingkasanPerLapangan({ tanggal_mulai, tanggal_selesai, lapangan_id }) {
        // Berangkat dari tabel lapangan agar semua lapangan di database ikut
        // tampil, termasuk yang belum punya transaksi pada periode pilihan.
        let query = `
            SELECT
                l.id AS lapangan_id,
                l.nama AS nama_lapangan,
                jl.nama AS jenis_lapangan,
                COUNT(b.id) AS jumlah_transaksi,
                COALESCE(SUM(b.total_biaya), 0) AS total_pendapatan
            FROM lapangan l
            JOIN jenis_lapangan jl ON l.jenis_id = jl.id
            LEFT JOIN booking b ON b.lapangan_id = l.id
              AND b.status IN ('dibayar', 'selesai')
              AND b.tanggal BETWEEN ? AND ?
        `;

        const params = [tanggal_mulai, tanggal_selesai];

        if (lapangan_id) {
            query += " WHERE l.id = ?";
            params.push(lapangan_id);
        }

        query += " GROUP BY l.id, l.nama, jl.nama ORDER BY total_pendapatan DESC, l.nama ASC";

        const [rows] = await db.execute(query, params);
        return rows;
    }
};

module.exports = Laporan;
