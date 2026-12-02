const db = require("../config/database");

function buildFilters({ search = "", aksi = "", tanggal_mulai = "", tanggal_selesai = "" } = {}) {
    const clauses = [];
    const params = [];

    if (search) {
        clauses.push(`(
            a.aksi LIKE ? OR a.detail LIKE ? OR u.nama LIKE ?
            OR u.username LIKE ? OR b.kode_booking LIKE ?
        )`);
        const keyword = `%${search}%`;
        params.push(keyword, keyword, keyword, keyword, keyword);
    }

    if (aksi) {
        clauses.push("a.aksi = ?");
        params.push(aksi);
    }

    if (tanggal_mulai) {
        clauses.push("DATE(a.waktu) >= ?");
        params.push(tanggal_mulai);
    }

    if (tanggal_selesai) {
        clauses.push("DATE(a.waktu) <= ?");
        params.push(tanggal_selesai);
    }

    return {
        where: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "",
        params
    };
}

const AuditLog = {
    async getAll({ search = "", aksi = "", tanggal_mulai = "", tanggal_selesai = "", urutan = "desc", limit = 100, offset = 0 } = {}) {
        const filters = buildFilters({ search, aksi, tanggal_mulai, tanggal_selesai });
        const order = urutan === "asc" ? "ASC" : "DESC";
        const query = `
            SELECT
                a.id,
                a.aksi,
                a.detail,
                a.ip_address,
                a.waktu,
                u.nama AS nama_user,
                u.username,
                b.kode_booking
            FROM audit_log a
            LEFT JOIN users u ON a.user_id = u.id
            LEFT JOIN booking b ON a.booking_id = b.id
            ${filters.where}
            ORDER BY a.waktu ${order}
            LIMIT ? OFFSET ?
        `;

        const [rows] = await db.execute(query, [...filters.params, Number(limit), Number(offset)]);
        return rows;
    },

    async count(filtersInput = {}) {
        const filters = buildFilters(filtersInput);
        const query = `
            SELECT COUNT(*) AS total
            FROM audit_log a
            LEFT JOIN users u ON a.user_id = u.id
            LEFT JOIN booking b ON a.booking_id = b.id
            ${filters.where}
        `;
        const [rows] = await db.execute(query, filters.params);
        return rows[0].total;
    },

    async getActions() {
        const [rows] = await db.execute("SELECT DISTINCT aksi FROM audit_log ORDER BY aksi ASC");
        return rows.map((row) => row.aksi);
    }
};

module.exports = AuditLog;
