
const express = require("express");
const router = express.Router();

const bookingController = require("../controllers/bookingController");
const { authenticate, authorize } = require("../middleware/authMiddleware");

// Semua endpoint booking membutuhkan login
router.use(authenticate);

// Jadwal lapangan
router.get(
    "/jadwal",
    bookingController.getJadwal
);

// Riwayat milik penyewa
router.get(
    "/riwayat",
    authorize("penyewa"),
    bookingController.getRiwayat
);

// Pembatalan booking oleh penyewa
router.put(
    "/:id/batal",
    authorize("penyewa"),
    bookingController.cancelOwn
);

// Daftar booking untuk petugas
router.get(
    "/opsi-formulir",
    authorize("petugas"),
    bookingController.getStaffFormOptions
);

router.get(
    "/opsi-penyewa",
    authorize("penyewa"),
    bookingController.getTenantFormOptions
);

router.get(
    "/",
    authorize("petugas"),
    bookingController.getAll
);

// Membuat booking oleh penyewa atau petugas
router.post(
    "/",
    authorize("penyewa", "petugas"),
    bookingController.create
);

// Konfirmasi pembayaran oleh petugas
router.put(
    "/:id/bayar",
    authorize("petugas"),
    bookingController.confirmPayment
);

// Pembatalan oleh petugas
router.put(
    "/:id/batal-petugas",
    authorize("petugas"),
    bookingController.cancelByStaff
);

// Menyelesaikan booking oleh petugas
router.put(
    "/:id/selesai",
    authorize("petugas"),
    bookingController.completeBooking
);

router.get(
    "/:id/bukti",
    authenticate,
    authorize("penyewa", "petugas"),
    bookingController.getBukti
);

module.exports = router;
