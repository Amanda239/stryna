const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");

const {
    authenticate
} = require("../middleware/authMiddleware");

// REGISTER
router.post("/register", authController.register);

// LOGIN
router.post("/login", authController.login);

// LOGOUT
router.post("/logout", authenticate, authController.logout);

// PROFILE
router.get("/profile", authenticate, authController.profile);

module.exports = router;