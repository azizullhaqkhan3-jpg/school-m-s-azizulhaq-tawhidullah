const express = require("express");

const {
  createResult,
  getResults,
  getStudentResults,
  getExamResults,
  updateResult,
  deleteResult,
} = require("../controllers/resultController");

const {
  protect,
  authorize,
  authorizeStudent,
} = require("../middleware/authMiddleware");

const router = express.Router();

// =====================================================
// CREATE RESULT
// ADMIN + TEACHER
// =====================================================

router.post(
  "/",
  protect,
  authorize("ADMIN", "TEACHER"),
  createResult
);

// =====================================================
// GET ALL RESULTS
// ADMIN + TEACHER
// =====================================================

router.get(
  "/",
  protect,
  authorize("ADMIN", "TEACHER", "STUDENT"),
  getResults
);

// =====================================================
// GET STUDENT RESULTS
// ADMIN + TEACHER + OWN STUDENT
// =====================================================

router.get(
  "/student/:studentId",
  protect,
  authorize(
    "ADMIN",
    "TEACHER",
    "STUDENT"
  ),
  authorizeStudent,
  getStudentResults
);

// =====================================================
// GET EXAM RESULTS
// ADMIN + TEACHER
// =====================================================

router.get(
  "/exam/:examId",
  protect,
  authorize("ADMIN", "TEACHER"),
  getExamResults
);

// =====================================================
// UPDATE RESULT
// ADMIN + TEACHER
// =====================================================

router.put(
  "/:id",
  protect,
  authorize("ADMIN", "TEACHER"),
  updateResult
);

// =====================================================
// DELETE RESULT
// ADMIN ONLY
// =====================================================

router.delete(
  "/:id",
  protect,
  authorize("ADMIN"),
  deleteResult
);

// =====================================================
// EXPORT
// =====================================================

module.exports = router;