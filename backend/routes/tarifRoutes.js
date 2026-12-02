const express = require("express");
const router = express.Router();

const controller = require("../controllers/tarifController");

const {
    authenticate,
    authorize
} = require("../middleware/authMiddleware");

// Semua endpoint hanya untuk Admin
router.use(authenticate, authorize("admin"));

router.get("/", controller.getAll);
router.get("/:id", controller.getById);
router.post("/", controller.create);
router.put("/:id", controller.update);
router.delete("/:id", controller.delete);

module.exports = router;