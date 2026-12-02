const { auditIp } = require("../utils/auditIp");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const db = require("../config/database");

// REGISTER
exports.register = async (req, res) => {
    try {
        const { nama, password, email, no_hp } = req.body;
        const emailValue = String(email || "").trim().toLowerCase();

        if (!nama || !emailValue || !password) {
            return res.status(400).json({
                success: false,
                message: "Nama, email, dan password wajib diisi."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue) || emailValue.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Format email tidak valid atau terlalu panjang."
            });
        }

        if (nama.trim().length > 100 || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Periksa panjang nama atau password. Password minimal 8 karakter."
            });
        }

        const existingEmail = await User.findByEmail(emailValue);

        if (existingEmail) {
            return res.status(409).json({
                success: false,
                message: "Email sudah digunakan."
            });
        }

        const username = await User.usernameFromEmail(emailValue);
        const hashedPassword = await bcrypt.hash(password, 10);

        const userId = await User.create({
            nama: nama.trim(),
            username,
            password: hashedPassword,
            email: emailValue,
            no_hp: no_hp?.trim() || null
        });

        await db.execute(
            `INSERT INTO audit_log (user_id, aksi, detail, ip_address)
             VALUES (?, ?, ?, ?)`,
            [userId, "REGISTER", "Pendaftaran akun penyewa", auditIp(req)]
        );

        res.status(201).json({
            success: true,
            message: "Pendaftaran berhasil. Silakan login."
        });

    } catch (error) {
        console.error("Register error:", error);

        res.status(500).json({
            success: false,
            message: "Terjadi kesalahan saat mendaftar."
        });
    }
};

// LOGIN
exports.login = async (req, res) => {
    try {
        const { identifier, email, username, password } = req.body;
        const akun = String(identifier || email || username || "").trim();

        if (!akun || !password) {
            return res.status(400).json({
                success: false,
                message: "Email dan password wajib diisi."
            });
        }

        const user = await User.findByIdentifier(akun);

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                success: false,
                message: "Email atau password salah."
            });
        }

        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                message: "Akun sedang dinonaktifkan."
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }
        );

        await db.execute(
            `INSERT INTO audit_log (user_id, aksi, detail, ip_address)
             VALUES (?, ?, ?, ?)`,
            [user.id, "LOGIN", "Login berhasil", auditIp(req)]
        );

        res.json({
            success: true,
            message: "Login berhasil.",
            token,
            user: {
                id: user.id,
                nama: user.nama,
                username: user.username,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            success: false,
            message: "Terjadi kesalahan saat login."
        });
    }
};

// LOGOUT
exports.logout = async (req, res) => {
    try {
        await db.execute(
            `INSERT INTO audit_log (user_id, aksi, detail, ip_address)
             VALUES (?, ?, ?, ?)`,
            [req.user.id, "LOGOUT", "Logout berhasil", auditIp(req)]
        );

        res.json({
            success: true,
            message: "Logout berhasil. Silakan hapus token dari aplikasi."
        });

    } catch (error) {
        console.error("Logout error:", error);

        res.status(500).json({
            success: false,
            message: "Terjadi kesalahan saat logout."
        });
    }
};

// PROFILE
exports.profile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Pengguna tidak ditemukan."
            });
        }

        res.json({
            success: true,
            data: user
        });

    } catch (error) {
        console.error("Profile error:", error);

        res.status(500).json({
            success: false,
            message: "Gagal mengambil profil."
        });
    }
};