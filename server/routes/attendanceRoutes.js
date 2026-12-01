const express = require("express");

const {
  createAttendance,
  getAttendance,
  getAttendanceById,
  updateAttendance,
  deleteAttendance,
  getStudentAttendancePercentage,
} = require("../controllers/attendanceController");

const {
  protect,
  authorize,
  authorizeStudent,
} = require("../middleware/authMiddleware");

const router = express.Router();

// =====================================================
// CREATE ATTENDANCE
//
// ADMIN + TEACHER
//
// ADMIN  -> any student
// TEACHER -> students in assigned classes
// STUDENT -> denied
// =====================================================

router.post(
  "/",
  protect,
  authorize("ADMIN", "TEACHER"),
  createAttendance
);

// =====================================================
// GET ALL ATTENDANCE
//
// ADMIN    -> all attendance
// TEACHER  -> assigned classes
// STUDENT  -> own attendance only
// =====================================================

router.get(
  "/",
  protect,
  authorize(
    "ADMIN",
    "TEACHER",
    "STUDENT"
  ),
  getAttendance
);

// =====================================================
// STUDENT ATTENDANCE PERCENTAGE
//
// ADMIN    -> any student
// TEACHER  -> assigned class
// STUDENT  -> own student only
// =====================================================

router.get(
  "/student/:studentId/percentage",
  protect,
  authorize(
    "ADMIN",
    "TEACHER",
    "STUDENT"
  ),
  authorizeStudent,
  getStudentAttendancePercentage
);

// =====================================================
// GET SINGLE ATTENDANCE
//
// ADMIN    -> any
// TEACHER  -> assigned class
// STUDENT  -> own attendance
// =====================================================

router.get(
  "/:id",
  protect,
  authorize(
    "ADMIN",
    "TEACHER",
    "STUDENT"
  ),
  getAttendanceById
);

// =====================================================
// UPDATE ATTENDANCE
//
// ADMIN    -> any
// TEACHER  -> assigned class
// STUDENT  -> denied
// =====================================================

router.put(
  "/:id",
  protect,
  authorize(
    "ADMIN",
    "TEACHER"
  ),
  updateAttendance
);

// =====================================================
// DELETE ATTENDANCE
//
// ADMIN ONLY
// =====================================================

router.delete(
  "/:id",
  protect,
  authorize("ADMIN"),
  deleteAttendance
);

// =====================================================
// EXPORT ROUTER
// =====================================================

module.exports = router;