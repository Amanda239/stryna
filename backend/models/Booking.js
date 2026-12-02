
const db = require("../config/database");

// Daftar kolom yang boleh dipakai untuk pengurutan dari query string.
const SORT_COLUMNS = {
    created_at: "b.created_at",
    kode_booking: "b.kode_booking",
    tanggal: "b.tanggal",
    jam_mulai: "b.jam_mulai",
    total_biaya: "b.total_biaya",
    status: "b.status",
    penyewa_nama: "u.nama",
    lapangan_nama: "l.nama",
};

function buildDaftarFilters({ search = "", status = "", tanggal = "" } = {}) {
    const clauses = [];
    const params = [];

    if (search) {
        clauses.push(`(
            b.kode_booking LIKE ? OR u.nama LIKE ? OR u.username LIKE ?
            OR l.nama LIKE ? OR j.nama LIKE ?
        )`);
        const keyword = `%${search}%`;
        params.push(keyword, keyword, keyword, keyword, keyword);
    }

    if (status) {
        clauses.push("b.status = ?");
        params.push(status);
    }

    if (tanggal) {
        clauses.push("DATE(b.tanggal) = ?");
        params.push(tanggal);
    }

    return {
        where: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "",
        params
    };
}

const Booking = {
    async getAll({ search = "", status = "", tanggal = "", sort = "created_at", urutan = "desc", limit = 10, offset = 0 } = {}) {
        const filters = buildDaftarFilters({ search, status, tanggal });
        const column = SORT_COLUMNS[sort] || SORT_COLUMNS.created_at;
        const order = urutan === "asc" ? "ASC" : "DESC";

        const [rows] = await db.execute(`
            SELECT
                b.*,
                u.nama AS penyewa_nama,
                u.username AS penyewa_username,
                u.no_hp,
                l.nama AS lapangan_nama,
                j.nama AS jenis_lapangan
            FROM booking b
            JOIN users u ON b.user_id = u.id
            JOIN lapangan l ON b.lapangan_id = l.id
            JOIN jenis_lapangan j ON l.jenis_id = j.id
            ${filters.where}
            ORDER BY ${column} ${order}, b.id DESC
            LIMIT ? OFFSET ?
        `, [...filters.params, Number(limit), Number(offset)]);

        return rows;
    },

    async countAll(filtersInput = {}) {
        const filters = buildDaftarFilters(filtersInput);
        const [rows] = await db.execute(`
            SELECT COUNT(*) AS total
            FROM booking b
            JOIN users u ON b.user_id = u.id
            JOIN lapangan l ON b.lapangan_id = l.id
            JOIN jenis_lapangan j ON l.jenis_id = j.id
            ${filters.where}
        `, filters.params);

        return rows[0].total;
    },

    async getById(id) {
        const [rows] = await db.query(`
            SELECT
                b.*,
                u.nama AS penyewa_nama,
                u.username AS penyewa_username,
                u.no_hp,
                l.nama AS lapangan_nama,
                l.gambar,
                j.nama AS jenis_lapangan
            FROM booking b
            JOIN users u ON b.user_id = u.id
            JOIN lapangan l ON b.lapangan_id = l.id
            JOIN jenis_lapangan j ON l.jenis_id = j.id
            WHERE b.id = ?
            LIMIT 1
        `, [id]);

        return rows[0] || null;
    },

    async getByUser(userId) {
        const [rows] = await db.query(`
            SELECT
                b.*,
                l.nama AS lapangan_nama,
                l.gambar,
                j.nama AS jenis_lapangan
            FROM booking b
            JOIN lapangan l ON b.lapangan_id = l.id
            JOIN jenis_lapangan j ON l.jenis_id = j.id
            WHERE b.user_id = ?
            ORDER BY b.created_at DESC
            LIMIT 100
        `, [userId]);

        return rows;
    },

    async getSchedule(lapanganId, tanggal) {
        const [rows] = await db.query(`
            SELECT
                id,
                jam_mulai,
                jam_selesai,
                status
            FROM booking
            WHERE lapangan_id = ?
              AND tanggal = ?
              AND status != 'dibatalkan'
            ORDER BY jam_mulai ASC
        `, [lapanganId, tanggal]);

        return rows;
    },

    async getLapangan(connection, lapanganId) {
        const [rows] = await connection.query(`
            SELECT *
            FROM lapangan
            WHERE id = ?
              AND status = 'aktif'
            LIMIT 1
        `, [lapanganId]);

        return rows[0] || null;
    },

    async getTarif(connection, lapanganId, tipeHari, pakaiLampu) {
        const [rows] = await connection.query(`
            SELECT harga_per_jam
            FROM tarif
            WHERE lapangan_id = ?
              AND tipe_hari = ?
              AND pakai_lampu = ?
            LIMIT 1
        `, [lapanganId, tipeHari, pakaiLampu]);

        return rows[0] || null;
    },

    async create(connection, data) {
        const [result] = await connection.query(`
            INSERT INTO booking (
                kode_booking,
                user_id,
                lapangan_id,
                tanggal,
                jam_mulai,
                jam_selesai,
                durasi_jam,
                total_biaya,
                status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            data.kode_booking,
            data.user_id,
            data.lapangan_id,
            data.tanggal,
            data.jam_mulai,
            data.jam_selesai,
            data.durasi_jam,
            data.total_biaya,
            "menunggu_pembayaran"
        ]);

        return result.insertId;
    },

    async updateStatus(id, status) {
        const [result] = await db.query(`
            UPDATE booking
            SET status = ?
            WHERE id = ?
        `, [status, id]);

        return result.affectedRows;
    }
};

module.exports = Booking;