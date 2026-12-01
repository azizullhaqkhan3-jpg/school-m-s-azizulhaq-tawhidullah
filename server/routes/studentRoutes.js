const express = require("express");

const router = express.Router();

const {
  createStudent,
  getStudents,
  getMyStudentProfile,
  getStudent,
  updateStudent,
  deleteStudent,
} = require("../controllers/studentController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

// =====================================================
// STUDENT ROUTES
// =====================================================

// =====================================================
// GET MY PROFILE
// =====================================================
// STUDENT ONLY
// GET /api/students/me
// =====================================================

router.get(
  "/me",
  protect,
  authorize("STUDENT"),
  getMyStudentProfile
);

// =====================================================
// ADMIN + TEACHER
// =====================================================

// -----------------------------------------------------
// GET ALL STUDENTS
// GET /api/students
// -----------------------------------------------------

router.get(
  "/",
  protect,
  authorize("ADMIN", "TEACHER"),
  getStudents
);

// -----------------------------------------------------
// GET SINGLE STUDENT
// GET /api/students/:id
// -----------------------------------------------------

router.get(
  "/:id",
  protect,
  authorize("ADMIN", "TEACHER"),
  getStudent
);

// =====================================================
// ADMIN ONLY
// =====================================================

// -----------------------------------------------------
// CREATE STUDENT
// POST /api/students
// -----------------------------------------------------

router.post(
  "/",
  protect,
  authorize("ADMIN"),
  createStudent
);

// -----------------------------------------------------
// UPDATE STUDENT
// PUT /api/students/:id
// -----------------------------------------------------

router.put(
  "/:id",
  protect,
  authorize("ADMIN"),
  updateStudent
);

// -----------------------------------------------------
// DELETE STUDENT
// DELETE /api/students/:id
// -----------------------------------------------------

router.delete(
  "/:id",
  protect,
  authorize("ADMIN"),
  deleteStudent
);

// =====================================================
// EXPORT
// =====================================================

module.exports = router;