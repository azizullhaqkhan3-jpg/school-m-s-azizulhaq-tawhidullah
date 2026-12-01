const express = require("express");

const {
  createClass,
  getClasses,
  getClass,
  updateClass,
  deleteClass,
  createSection,
  getSections,
  updateSection,
  deleteSection,
} = require("../controllers/classController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

const router = express.Router();

// =====================================================
// CLASS ROUTES
// =====================================================

// ADMIN ONLY
// Create Class
router.post(
  "/",
  protect,
  authorize("ADMIN"),
  createClass
);

// ADMIN + TEACHER
// View All Classes
router.get(
  "/",
  protect,
  authorize("ADMIN", "TEACHER"),
  getClasses
);

// ADMIN + TEACHER
// View Single Class
router.get(
  "/:id",
  protect,
  authorize("ADMIN", "TEACHER"),
  getClass
);

// ADMIN ONLY
// Update Class
router.put(
  "/:id",
  protect,
  authorize("ADMIN"),
  updateClass
);

// ADMIN ONLY
// Delete Class
router.delete(
  "/:id",
  protect,
  authorize("ADMIN"),
  deleteClass
);

// =====================================================
// SECTION ROUTES
// =====================================================

// ADMIN ONLY
// Create Section
router.post(
  "/:classId/sections",
  protect,
  authorize("ADMIN"),
  createSection
);

// ADMIN + TEACHER
// View Sections
router.get(
  "/:classId/sections",
  protect,
  authorize("ADMIN", "TEACHER"),
  getSections
);

// ADMIN ONLY
// Update Section
router.put(
  "/sections/:id",
  protect,
  authorize("ADMIN"),
  updateSection
);

// ADMIN ONLY
// Delete Section
router.delete(
  "/sections/:id",
  protect,
  authorize("ADMIN"),
  deleteSection
);

module.exports = router;