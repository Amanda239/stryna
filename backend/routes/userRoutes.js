const express = require("express");
const router = express.Router();

const userController = require("../controllers/userController");
const { authenticate, authorize } = require("../middleware/authMiddleware");

// Semua endpoint hanya untuk admin
router.use(authenticate, authorize("admin"));

router.get("/", userController.getAll);
router.post("/", userController.create);
router.put("/:id", userController.update);
router.patch("/:id/status", userController.updateStatus);
router.patch("/:id/password", userController.updatePassword);
router.delete("/:id", userController.delete);

module.exports = router;