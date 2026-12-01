const express = require("express");

const {
  createTeacher,
  getTeachers,
  getTeacher,
  getMyTeacherProfile,
  updateTeacher,
  updateMyTeacherProfile,
  deleteTeacher,
} = require("../controllers/teacherController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

const router = express.Router();

// =====================================================
// TEACHER ROUTES
// =====================================================

// =====================================================
// MY TEACHER PROFILE
// =====================================================

// -----------------------------------------------------
// GET MY PROFILE
// TEACHER ONLY
// -----------------------------------------------------
//
// The teacher ID is NOT taken from the URL.
// The authenticated user's ID comes from JWT.
//
// GET /api/teachers/me
// -----------------------------------------------------

router.get(
  "/me",
  protect,
  authorize("TEACHER"),
  getMyTeacherProfile
);

// -----------------------------------------------------
// UPDATE MY PROFILE
// TEACHER ONLY
// -----------------------------------------------------
//
// Teacher can update only their own profile.
//
// PUT /api/teachers/me
// -----------------------------------------------------

router.put(
  "/me",
  protect,
  authorize("TEACHER"),
  updateMyTeacherProfile
);

// =====================================================
// ADMIN ONLY
// =====================================================

// -----------------------------------------------------
// CREATE TEACHER
// -----------------------------------------------------
//
// POST /api/teachers
// -----------------------------------------------------

router.post(
  "/",
  protect,
  authorize("ADMIN"),
  createTeacher
);

// -----------------------------------------------------
// GET ALL TEACHERS
// -----------------------------------------------------
//
// GET /api/teachers
// -----------------------------------------------------

router.get(
  "/",
  protect,
  authorize("ADMIN"),
  getTeachers
);

// -----------------------------------------------------
// GET SINGLE TEACHER
// -----------------------------------------------------
//
// GET /api/teachers/:id
// -----------------------------------------------------

router.get(
  "/:id",
  protect,
  authorize("ADMIN"),
  getTeacher
);

// -----------------------------------------------------
// UPDATE TEACHER
// -----------------------------------------------------
//
// PUT /api/teachers/:id
// -----------------------------------------------------

router.put(
  "/:id",
  protect,
  authorize("ADMIN"),
  updateTeacher
);

// -----------------------------------------------------
// DELETE TEACHER
// -----------------------------------------------------
//
// DELETE /api/teachers/:id
// -----------------------------------------------------

router.delete(
  "/:id",
  protect,
  authorize("ADMIN"),
  deleteTeacher
);

// =====================================================
// EXPORT
// =====================================================

module.exports = router;