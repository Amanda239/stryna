const { auditIp } = require("../utils/auditIp");

const User = require("../models/User");
const db = require("../config/database");
const bcrypt = require("bcryptjs");

// Mengambil seluruh pengguna
exports.getAll = async (req, res) => {
    try {
        const users = await User.getAll();

        return res.status(200).json({
            success: true,
            message: "Data pengguna berhasil diambil.",
            data: users
        });

    } catch (error) {
        console.error("Get users error:", error);

        return res.status(500).json({
            success: false,
            message: "Gagal mengambil data pengguna."
        });
    }
};

// Menambahkan pengguna
exports.create = async (req, res) => {
    try {
        const { nama, username, password, email, no_hp, role } = req.body;
        const emailValue = String(email || "").trim().toLowerCase();

        if (!nama || !emailValue || !password || !role) {
            return res.status(400).json({
                success: false,
                message: "Nama, email, password, dan role wajib diisi."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue) || emailValue.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Format email tidak valid atau terlalu panjang."
            });
        }

        if (!["penyewa", "petugas", "admin"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Role hanya boleh penyewa, petugas, atau admin."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password minimal 8 karakter."
            });
        }

        // Email adalah identitas utama; username lama tetap diterima bila dikirim.
        const usernameValue = String(username || "").trim() || await User.usernameFromEmail(emailValue);
        const duplicate = await User.checkDuplicate(usernameValue, emailValue);

        if (duplicate) {
            return res.status(409).json({
                success: false,
                message: "Username atau email sudah digunakan."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const userId = await User.createByAdmin({
            nama,
            username: usernameValue,
            password: hashedPassword,
            email: emailValue,
            no_hp,
            role
        });

        await db.execute(
            `INSERT INTO audit_log (user_id, aksi, detail, ip_address)
             VALUES (?, ?, ?, ?)`,
            [
                req.user.id,
                "CREATE_USER",
                `Admin menambahkan pengguna ${usernameValue} dengan role ${role}`,
                auditIp(req)
        ]
        );

        return res.status(201).json({
            success: true,
            message: "Pengguna berhasil ditambahkan.",
            data: { id: userId }
        });

    } catch (error) {
        console.error("Create user error:", error);

        return res.status(500).json({
            success: false,
            message: "Gagal menambahkan pengguna."
        });
    }
};

// Mengubah data pengguna
exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        const { nama, username, email, no_hp, role, password } = req.body;
        const emailValue = String(email || "").trim().toLowerCase();

        if (!nama || !username || !emailValue || !role) {
            return res.status(400).json({
                success: false,
                message: "Nama, email, username, dan role wajib diisi."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue) || emailValue.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Format email tidak valid atau terlalu panjang."
            });
        }

        if (!["penyewa", "petugas", "admin"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Role hanya boleh penyewa, petugas, atau admin."
            });
        }

        if (password && String(password).length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password minimal 8 karakter."
            });
        }

        // Akun yang sedang dipakai tidak boleh diubah dari halaman kelola user.
        if (Number(id) === Number(req.user.id)) {
            return res.status(400).json({
                success: false,
                message: "Akun yang sedang digunakan tidak dapat diubah di sini."
            });
        }

        const existingUser = await User.findById(id);

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: "Pengguna tidak ditemukan."
            });
        }

        const duplicate = await User.checkDuplicate(username, emailValue, id);

        if (duplicate) {
            return res.status(409).json({
                success: false,
                message: "Username atau email sudah digunakan."
            });
        }

        await User.update(id, {
            nama,
            username,
            email: emailValue,
            no_hp,
            role
        });

        // Password opsional: kosong berarti password lama tetap dipakai.
        if (password) {
            await User.updatePassword(id, await bcrypt.hash(String(password), 10));
        }

        await db.execute(
            `INSERT INTO audit_log (user_id, aksi, detail, ip_address)
             VALUES (?, ?, ?, ?)`,
            [
                req.user.id,
                "UPDATE_USER",
                `Admin mengubah data pengguna ID ${id}`,
                auditIp(req)
        ]
        );

        return res.status(200).json({
            success: true,
            message: "Data pengguna berhasil diperbarui."
        });

    } catch (error) {
        console.error("Update user error:", error);

        return res.status(500).json({
            success: false,
            message: "Gagal memperbarui data pengguna."
        });
    }
};

// Mengubah status aktif pengguna
exports.updateStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { is_active } = req.body;

        if (![0, 1, true, false].includes(is_active)) {
            return res.status(400).json({
                success: false,
                message: "Status harus bernilai 0 atau 1."
            });
        }

        if (Number(id) === Number(req.user.id)) {
            return res.status(400).json({
                success: false,
                message: "Kamu tidak dapat menonaktifkan akun sendiri."
            });
        }

        const existingUser = await User.findById(id);

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: "Pengguna tidak ditemukan."
            });
        }

        const status = Number(is_active);

        await User.updateStatus(id, status);

        await db.execute(
            `INSERT INTO audit_log (user_id, aksi, detail, ip_address)
             VALUES (?, ?, ?, ?)`,
            [
                req.user.id,
                "UPDATE_USER_STATUS",
                `Admin mengubah status pengguna ID ${id} menjadi ${status}`,
                auditIp(req)
        ]
        );

        return res.status(200).json({
            success: true,
            message: "Status pengguna berhasil diperbarui."
        });

    } catch (error) {
        console.error("Update user status error:", error);

        return res.status(500).json({
            success: false,
            message: "Gagal mengubah status pengguna."
        });
    }
};

// Mengubah password pengguna
exports.updatePassword = async (req, res) => {
    try {
        const { id } = req.params;
        const { password } = req.body;

        if (!password || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password minimal 8 karakter."
            });
        }

        const existingUser = await User.findById(id);

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: "Pengguna tidak ditemukan."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await User.updatePassword(id, hashedPassword);

        await db.execute(
            `INSERT INTO audit_log (user_id, aksi, detail, ip_address)
             VALUES (?, ?, ?, ?)`,
            [
                req.user.id,
                "UPDATE_USER_PASSWORD",
                `Admin mengubah password pengguna ID ${id}`,
                auditIp(req)
        ]
        );

        return res.status(200).json({
            success: true,
            message: "Password pengguna berhasil diubah."
        });

    } catch (error) {
        console.error("Update user password error:", error);

        return res.status(500).json({
            success: false,
            message: "Gagal mengubah password pengguna."
        });
    }
};

// Menghapus pengguna
exports.delete = async (req, res) => {
    try {
        const { id } = req.params;

        if (Number(id) === Number(req.user.id)) {
            return res.status(400).json({
                success: false,
                message: "Kamu tidak dapat menghapus akun sendiri."
            });
        }

        const existingUser = await User.findById(id);

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: "Pengguna tidak ditemukan."
            });
        }

        try {
            await User.delete(id);
        } catch (error) {
            if (error.code === "ER_ROW_IS_REFERENCED_2") {
                return res.status(409).json({
                    success: false,
                    message: "Pengguna tidak dapat dihapus karena masih memiliki data terkait."
                });
            }

            throw error;
        }

        await db.execute(
            `INSERT INTO audit_log (user_id, aksi, detail, ip_address)
             VALUES (?, ?, ?, ?)`,
            [
                req.user.id,
                "DELETE_USER",
                `Admin menghapus pengguna ${existingUser.username}`,
                auditIp(req)
        ]
        );

        return res.status(200).json({
            success: true,
            message: "Pengguna berhasil dihapus."
        });

    } catch (error) {
        console.error("Delete user error:", error);

        return res.status(500).json({
            success: false,
            message: "Gagal menghapus pengguna."
        });
    }
};
