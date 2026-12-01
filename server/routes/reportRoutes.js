const express = require("express");

const {
  getDashboardReport,
  getStudentReport,
  getClassReport,
  getFeeReport,
  getAttendanceReport,
  getResultReport,
} = require("../controllers/reportController");

const {
  protect,
  authorize,
  authorizeStudent,
} = require("../middleware/authMiddleware");

const router = express.Router();

// =====================================================
// DASHBOARD REPORT
// ADMIN + TEACHER
// =====================================================

router.get(
  "/dashboard",
  protect,
  authorize("ADMIN", "TEACHER"),
  getDashboardReport
);

// =====================================================
// STUDENT REPORT
// ADMIN    -> Any student
// TEACHER  -> Any student
// STUDENT  -> Own student report only
// =====================================================

router.get(
  "/student/:studentId",
  protect,
  authorizeStudent,
  getStudentReport
);

// =====================================================
// CLASS REPORT
// ADMIN + TEACHER
// =====================================================

router.get(
  "/class/:classId",
  protect,
  authorize("ADMIN", "TEACHER"),
  getClassReport
);

// =====================================================
// FEE REPORT
// ADMIN ONLY
// =====================================================

router.get(
  "/fees",
  protect,
  authorize("ADMIN"),
  getFeeReport
);

// =====================================================
// ATTENDANCE REPORT
// ADMIN + TEACHER
// =====================================================

router.get(
  "/attendance",
  protect,
  authorize("ADMIN", "TEACHER"),
  getAttendanceReport
);

// =====================================================
// RESULT REPORT
// ADMIN + TEACHER
// =====================================================

router.get(
  "/results",
  protect,
  authorize("ADMIN", "TEACHER"),
  getResultReport
);

// =====================================================
// EXPORT ROUTER
// =====================================================

module.exports = router;