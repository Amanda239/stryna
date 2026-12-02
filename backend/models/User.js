
const db = require("../config/database");

const User = {
    async findByUsername(username) {
        const [rows] = await db.execute(
            "SELECT * FROM users WHERE username = ? LIMIT 1",
            [username]
        );

        return rows[0];
    },

    async findByEmail(email) {
        const [rows] = await db.execute(
            "SELECT * FROM users WHERE email = ? LIMIT 1",
            [email]
        );

        return rows[0];
    },

    // Email dipakai sebagai identitas utama; username lama tetap bisa login.
    async findByIdentifier(identifier) {
        const value = String(identifier || "").trim();

        return value.includes("@")
            ? this.findByEmail(value.toLowerCase())
            : this.findByUsername(value);
    },

    // Buat username unik otomatis dari email untuk pendaftaran baru.
    async usernameFromEmail(email) {
        const base = String(email)
            .split("@")[0]
            .replace(/[^a-zA-Z0-9_]/g, "")
            .slice(0, 40) || "user";

        let candidate = base;
        let suffix = 1;

        while (await this.findByUsername(candidate)) {
            const tail = String(suffix++);
            candidate = `${base.slice(0, 50 - tail.length)}${tail}`;
        }

        return candidate;
    },

    async findById(id) {
        const [rows] = await db.execute(
            `SELECT id, nama, username, email, no_hp, role,
                    foto, is_active, created_at
             FROM users
             WHERE id = ?
             LIMIT 1`,
            [id]
        );

        return rows[0];
    },

    // Membuat akun penyewa melalui register
    async create(user) {
        const [result] = await db.execute(
            `INSERT INTO users
            (nama, username, password, email, no_hp, role)
            VALUES (?, ?, ?, ?, ?, 'penyewa')`,
            [
                user.nama,
                user.username,
                user.password,
                user.email || null,
                user.no_hp || null
            ]
        );

        return result.insertId;
    },

    // Mengambil seluruh pengguna
    async getAll() {
        const [rows] = await db.execute(
            `SELECT id, nama, username, email, no_hp,
                    role, foto, is_active, created_at
             FROM users
             ORDER BY created_at DESC
             LIMIT 200`
        );

        return rows;
    },

    // Mengecek username atau email yang sudah digunakan
    async checkDuplicate(username, email, excludeId = null) {
        let sql = `
            SELECT id FROM users
            WHERE (username = ? OR email = ?)
        `;

        const params = [username, email || null];

        if (excludeId) {
            sql += " AND id != ?";
            params.push(excludeId);
        }

        const [rows] = await db.execute(sql, params);
        return rows[0];
    },

    // Membuat akun melalui admin
    async createByAdmin(user) {
        const [result] = await db.execute(
            `INSERT INTO users
            (nama, username, password, email, no_hp, role)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                user.nama,
                user.username,
                user.password,
                user.email || null,
                user.no_hp || null,
                user.role
            ]
        );

        return result.insertId;
    },

    // Mengubah data pengguna
    async update(id, user) {
        const [result] = await db.execute(
            `UPDATE users
             SET nama = ?, username = ?, email = ?,
                 no_hp = ?, role = ?
             WHERE id = ?`,
            [
                user.nama,
                user.username,
                user.email || null,
                user.no_hp || null,
                user.role,
                id
            ]
        );

        return result.affectedRows;
    },

    // Mengubah password
    async updatePassword(id, password) {
        const [result] = await db.execute(
            `UPDATE users SET password = ? WHERE id = ?`,
            [password, id]
        );

        return result.affectedRows;
    },

    // Mengubah status akun
    async updateStatus(id, status) {
        const [result] = await db.execute(
            `UPDATE users SET is_active = ? WHERE id = ?`,
            [status, id]
        );

        return result.affectedRows;
    },

    // Menghapus akun
    async delete(id) {
        const [result] = await db.execute(
            "DELETE FROM users WHERE id = ?",
            [id]
        );

        return result.affectedRows;
    }
};

module.exports = User;
