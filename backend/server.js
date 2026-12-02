const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const jenisLapanganRoutes = require("./routes/jenisLapanganRoutes");
const path = require("path");
const lapanganRoutes = require("./routes/lapanganRoutes");
const tarifRoutes = require("./routes/tarifRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const userRoutes = require("./routes/userRoutes");
const laporanRoutes = require("./routes/laporanRoutes");
const auditLogRoutes = require("./routes/auditLogRoutes");

require("dotenv").config();

const db = require("./config/database");

const app = express();

// Middleware
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        callback(new Error("Origin tidak diizinkan."));
    },
    credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/api/lapangan", lapanganRoutes);
app.use("/api/tarif", tarifRoutes);
app.use("/api/booking", bookingRoutes);
app.use("/api/users", userRoutes);
app.use("/api/laporan", laporanRoutes);
app.use("/api/audit-log", auditLogRoutes);

// Test API
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "STRYNA API is running!"
    });
});

// Test koneksi database
app.get("/api/test-db", async (req, res) => {
    try {
        const [rows] = await db.query("SELECT DATABASE() AS database_name");

        res.json({
            success: true,
            message: "Database berhasil terhubung!",
            database: rows[0].database_name
        });
    } catch (error) {
        console.error("Database error:", error.message);

        res.status(500).json({
            success: false,
            message: "Koneksi database gagal."
        });
    }
});

// Menjalankan server
const PORT = process.env.PORT || 5000;

app.use("/api/auth", authRoutes);
app.use("/api/jenis-lapangan", jenisLapanganRoutes);

app.listen(PORT, () => {
    console.log(`STRYNA API berjalan di http://localhost:${PORT}`);
});