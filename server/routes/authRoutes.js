const express = require("express");

const router = express.Router();

const {
  register,
  login,
  getMe,
} = require("../controllers/authController");

const {
  protect,
} = require("../middleware/authMiddleware");

// =====================================================
// PUBLIC AUTHENTICATION ROUTES
// =====================================================

// -----------------------------------------------------
// REGISTER
// -----------------------------------------------------
//
// Public registration.
//
// IMPORTANT:
// authController.register() always creates STUDENT.
// The client cannot choose ADMIN or TEACHER.
// -----------------------------------------------------

router.post(
  "/register",
  register
);

// -----------------------------------------------------
// LOGIN
// -----------------------------------------------------
//
// All registered users can login.
// Role is loaded from the database and included
// in the generated JWT.
// -----------------------------------------------------

router.post(
  "/login",
  login
);

// =====================================================
// PROTECTED AUTHENTICATION ROUTES
// =====================================================

// -----------------------------------------------------
// GET CURRENT USER
// -----------------------------------------------------
//
// Requires a valid JWT token.
//
// Example:
// Authorization: Bearer <token>
// -----------------------------------------------------

router.get(
  "/me",
  protect,
  getMe
);

// =====================================================
// EXPORT
// =====================================================

module.exports = router;