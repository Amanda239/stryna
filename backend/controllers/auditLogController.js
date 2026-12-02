
const AuditLog = require("../models/AuditLog");

exports.getAll = async (req, res) => {
    try {
        const search = String(req.query.search || "").trim();
        const aksi = String(req.query.aksi || "").trim();
        const tanggal_mulai = String(req.query.tanggal_mulai || "").trim();
        const tanggal_selesai = String(req.query.tanggal_selesai || "").trim();
        const urutan = req.query.urutan === "asc" ? "asc" : "desc";
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
        const offset = (page - 1) * limit;
        const filterTanggalValid = (value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value);

        if (!filterTanggalValid(tanggal_mulai) || !filterTanggalValid(tanggal_selesai) ||
            (tanggal_mulai && tanggal_selesai && tanggal_mulai > tanggal_selesai)) {
            return res.status(400).json({
                success: false,
                message: "Rentang tanggal audit log tidak valid."
            });
        }

        const filters = { search, aksi, tanggal_mulai, tanggal_selesai };

        const [data, total, actions] = await Promise.all([
            AuditLog.getAll({ ...filters, urutan, limit, offset }),
            AuditLog.count(filters),
            AuditLog.getActions()
        ]);

        return res.status(200).json({
            success: true,
            message: "Data audit log berhasil diambil.",
            pagination: {
                page,
                limit,
                total: Number(total),
                total_pages: Math.ceil(total / limit)
            },
            filters: { actions },
            data
        });
    } catch (error) {
        console.error("Audit log:", error);
        return res.status(500).json({
            success: false,
            message: "Gagal mengambil data audit log."
        });
    }
};
