const express = require("express");
const router = express.Router();

const controller = require("../controllers/jenisLapanganController");

const {
    authenticate,
    authorize
} = require("../middleware/authMiddleware");

// Semua endpoint hanya untuk Admin
router.use(authenticate, authorize("admin"));

// GET semua jenis lapangan
router.get("/", controller.getAll);

// GET detail jenis lapangan
router.get("/:id", controller.getById);

// POST tambah jenis lapangan
router.post("/", controller.create);

// PUT edit jenis lapangan
router.put("/:id", controller.update);

// DELETE hapus jenis lapangan
router.delete("/:id", controller.delete);

module.exports = router;