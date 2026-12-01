const express = require("express");

const {
  createSubject,
  getSubjects,
  getSubject,
  updateSubject,
  deleteSubject,
} = require("../controllers/subjectController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

const router = express.Router();

// =====================================================
// SUBJECT ROUTES
// =====================================================

// -----------------------------------------------------
// CREATE SUBJECT
// ADMIN ONLY
// -----------------------------------------------------

router.post(
  "/",
  protect,
  authorize("ADMIN"),
  createSubject
);

// -----------------------------------------------------
// GET ALL SUBJECTS
// ADMIN + TEACHER
// -----------------------------------------------------

router.get(
  "/",
  protect,
  authorize("ADMIN", "TEACHER"),
  getSubjects
);

// -----------------------------------------------------
// GET SINGLE SUBJECT
// ADMIN + TEACHER
// -----------------------------------------------------

router.get(
  "/:id",
  protect,
  authorize("ADMIN", "TEACHER"),
  getSubject
);

// -----------------------------------------------------
// UPDATE SUBJECT
// ADMIN ONLY
// -----------------------------------------------------

router.put(
  "/:id",
  protect,
  authorize("ADMIN"),
  updateSubject
);

// -----------------------------------------------------
// DELETE SUBJECT
// ADMIN ONLY
// -----------------------------------------------------

router.delete(
  "/:id",
  protect,
  authorize("ADMIN"),
  deleteSubject
);

// =====================================================
// EXPORT ROUTER
// =====================================================

module.exports = router;