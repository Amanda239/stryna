
const express = require("express");
const router = express.Router();

const laporanController = require("../controllers/laporanController");
const {
    authenticate,
    authorize
} = require("../middleware/authMiddleware");

router.use(authenticate, authorize("admin"));

router.get("/pendapatan", laporanController.getPendapatan);
router.get("/pendapatan/export", laporanController.exportExcel);

module.exports = router;
