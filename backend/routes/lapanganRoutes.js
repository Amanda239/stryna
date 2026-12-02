const express = require("express");
const router = express.Router();

const controller = require("../controllers/lapanganController");

const {
    authenticate,
    authorize
} = require("../middleware/authMiddleware");

const upload = require("../middleware/uploadLapangan");

// Menangani error ketika upload gambar
const prosesGambar = (req, res, next) => {
    upload.single("gambar")(req, res, (error) => {
        if (error) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        next();
    });
};

// Semua endpoint hanya untuk Admin
router.use(authenticate, authorize("admin"));

router.get("/", controller.getAll);
router.get("/:id", controller.getById);
router.post("/", prosesGambar, controller.create);
router.put("/:id", prosesGambar, controller.update);
router.delete("/:id", controller.delete);

module.exports = router;