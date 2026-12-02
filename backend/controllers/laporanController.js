const { auditIp } = require("../utils/auditIp");

const Laporan = require("../models/Laporan");
const ExcelJS = require("exceljs");
const db = require("../config/database");

function validasiTanggal(mulai, selesai) {
    return mulai &&
        selesai &&
        /^\d{4}-\d{2}-\d{2}$/.test(mulai) &&
        /^\d{4}-\d{2}-\d{2}$/.test(selesai) &&
        mulai <= selesai;
}

exports.getPendapatan = async (req, res) => {
    try {
        const { tanggal_mulai, tanggal_selesai, lapangan_id } = req.query;

        if (!validasiTanggal(tanggal_mulai, tanggal_selesai)) {
            return res.status(400).json({
                success: false,
                message: "Tanggal mulai dan tanggal selesai tidak valid."
            });
        }

        const filter = { tanggal_mulai, tanggal_selesai, lapangan_id };
        const [data, perLapangan] = await Promise.all([
            Laporan.getPendapatan(filter),
            Laporan.getRingkasanPerLapangan(filter)
        ]);

        const totalPendapatan = perLapangan.reduce(
            (total, item) => total + Number(item.total_pendapatan),
            0
        );

        return res.status(200).json({
            success: true,
            message: "Laporan pendapatan berhasil diambil.",
            ringkasan: {
                jumlah_transaksi: data.length,
                total_pendapatan: totalPendapatan,
                per_lapangan: perLapangan
            },
            data
        });
    } catch (error) {
        console.error("Laporan pendapatan:", error);
        return res.status(500).json({
            success: false,
            message: "Gagal mengambil laporan pendapatan."
        });
    }
};

exports.exportExcel = async (req, res) => {
    try {
        const { tanggal_mulai, tanggal_selesai, lapangan_id } = req.query;

        if (!validasiTanggal(tanggal_mulai, tanggal_selesai)) {
            return res.status(400).json({
                success: false,
                message: "Tanggal mulai dan tanggal selesai tidak valid."
            });
        }

        const filter = { tanggal_mulai, tanggal_selesai, lapangan_id };
        const [data, perLapangan] = await Promise.all([
            Laporan.getPendapatan(filter),
            Laporan.getRingkasanPerLapangan(filter)
        ]);

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Laporan Pendapatan");

        worksheet.columns = [
            { header: "Kode Booking", key: "kode_booking", width: 22 },
            { header: "Nama Penyewa", key: "nama_penyewa", width: 25 },
            { header: "Lapangan", key: "nama_lapangan", width: 25 },
            { header: "Jenis Lapangan", key: "jenis_lapangan", width: 20 },
            { header: "Tanggal", key: "tanggal", width: 16 },
            { header: "Jam Mulai", key: "jam_mulai", width: 14 },
            { header: "Jam Selesai", key: "jam_selesai", width: 14 },
            { header: "Durasi (Jam)", key: "durasi_jam", width: 14 },
            { header: "Total Biaya", key: "total_biaya", width: 20 },
            { header: "Status", key: "status", width: 22 }
        ];

        data.forEach((item) => {
            worksheet.addRow({
                ...item,
                tanggal: String(item.tanggal).slice(0, 10),
                jam_mulai: String(item.jam_mulai),
                jam_selesai: String(item.jam_selesai),
                total_biaya: Number(item.total_biaya)
            });
        });

        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).alignment = { vertical: "middle" };
        worksheet.getColumn("total_biaya").numFmt = '"Rp" #,##0';

        const total = data.reduce(
            (sum, item) => sum + Number(item.total_biaya),
            0
        );

        worksheet.addRow({});
        const totalRow = worksheet.addRow({
            nama_penyewa: "TOTAL PENDAPATAN",
            total_biaya: total
        });

        totalRow.font = { bold: true };
        totalRow.getCell("total_biaya").numFmt = '"Rp" #,##0';

        const ringkasanSheet = workbook.addWorksheet("Rekap per Lapangan");
        ringkasanSheet.columns = [
            { header: "Lapangan", key: "nama_lapangan", width: 30 },
            { header: "Jenis", key: "jenis_lapangan", width: 22 },
            { header: "Jumlah Transaksi", key: "jumlah_transaksi", width: 20 },
            { header: "Total Pendapatan", key: "total_pendapatan", width: 22 }
        ];
        perLapangan.forEach((item) => ringkasanSheet.addRow({
            ...item,
            jumlah_transaksi: Number(item.jumlah_transaksi),
            total_pendapatan: Number(item.total_pendapatan)
        }));
        ringkasanSheet.getRow(1).font = { bold: true };
        ringkasanSheet.getColumn("total_pendapatan").numFmt = '"Rp" #,##0';

        await db.execute(
            `INSERT INTO audit_log (user_id, aksi, detail, ip_address)
             VALUES (?, 'EXPORT_LAPORAN', ?, ?)`,
            [
                req.user.id,
                `Export laporan pendapatan ${tanggal_mulai} sampai ${tanggal_selesai}`,
                auditIp(req)
        ]
        );

        const namaFile = `laporan-pendapatan-${tanggal_mulai}-${tanggal_selesai}.xlsx`;

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${namaFile}"`
        );

        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error("Export laporan:", error);
        return res.status(500).json({
            success: false,
            message: "Gagal mengekspor laporan."
        });
    }
};
