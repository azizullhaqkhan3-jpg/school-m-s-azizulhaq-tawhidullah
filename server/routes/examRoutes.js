const express = require("express");

const {
  createExam,
  getExams,
  getExam,
  updateExam,
  deleteExam,
} = require("../controllers/examController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

const router = express.Router();

// =====================================================
// GET ALL EXAMS
// ADMIN + TEACHER + STUDENT
// =====================================================

router.get(
  "/",
  protect,
  authorize("ADMIN", "TEACHER", "STUDENT"),
  getExams
);

// =====================================================
// GET SINGLE EXAM
// ADMIN + TEACHER + STUDENT
// =====================================================

router.get(
  "/:id",
  protect,
  authorize("ADMIN", "TEACHER", "STUDENT"),
  getExam
);

// =====================================================
// CREATE EXAM
// ADMIN + TEACHER
// =====================================================

router.post(
  "/",
  protect,
  authorize("ADMIN", "TEACHER"),
  createExam
);

// =====================================================
// UPDATE EXAM
// ADMIN + TEACHER
// =====================================================

router.put(
  "/:id",
  protect,
  authorize("ADMIN", "TEACHER"),
  updateExam
);

// =====================================================
// DELETE EXAM
// ADMIN ONLY
// =====================================================

router.delete(
  "/:id",
  protect,
  authorize("ADMIN"),
  deleteExam
);

module.exports = router;