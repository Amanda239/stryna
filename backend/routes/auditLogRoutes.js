
const express = require("express");
const router = express.Router();

const auditLogController = require("../controllers/auditLogController");
const {
    authenticate,
    authorize
} = require("../middleware/authMiddleware");

router.use(authenticate, authorize("admin"));

router.get("/", auditLogController.getAll);

module.exports = router;
