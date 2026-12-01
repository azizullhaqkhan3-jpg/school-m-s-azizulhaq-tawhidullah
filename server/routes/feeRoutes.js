const express = require("express");

const {
  createFee,
  getFees,
  getStudentFees,
  getFee,
  updateFee,
  deleteFee,
} = require("../controllers/feeController");

const {
  protect,
  authorize,
  authorizeStudent,
} = require("../middleware/authMiddleware");

const router = express.Router();

// =====================================================
// GET ALL FEES
// ADMIN + TEACHER
// =====================================================

router.get(
  "/",
  protect,
  authorize("ADMIN", "TEACHER", "STUDENT"),
  getFees
);

// =====================================================
// GET STUDENT OWN FEES
// ADMIN + TEACHER + OWN STUDENT
// =====================================================

router.get(
  "/student/:studentId",
  protect,
  authorize("ADMIN", "TEACHER", "STUDENT"),
  authorizeStudent,
  getStudentFees
);

// =====================================================
// GET SINGLE FEE
// ADMIN + TEACHER
// =====================================================

router.get(
  "/:id",
  protect,
  authorize("ADMIN", "TEACHER"),
  getFee
);

// =====================================================
// CREATE FEE
// ADMIN + TEACHER
// =====================================================

router.post(
  "/",
  protect,
  authorize("ADMIN", "TEACHER"),
  createFee
);

// =====================================================
// UPDATE FEE
// ADMIN + TEACHER
// =====================================================

router.put(
  "/:id",
  protect,
  authorize("ADMIN", "TEACHER"),
  updateFee
);

// =====================================================
// DELETE FEE
// ADMIN ONLY
// =====================================================

router.delete(
  "/:id",
  protect,
  authorize("ADMIN"),
  deleteFee
);

module.exports = router;