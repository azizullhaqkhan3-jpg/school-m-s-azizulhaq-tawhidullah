const express = require("express");

const {
  createAnnouncement,
  getAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
} = require("../controllers/announcementController");

const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get(
  "/",
  protect,
  authorize("ADMIN", "TEACHER", "STUDENT", "PARENT"),
  getAnnouncements
);

router.post(
  "/",
  protect,
  authorize("ADMIN", "TEACHER"),
  createAnnouncement
);

router.put(
  "/:id",
  protect,
  authorize("ADMIN", "TEACHER"),
  updateAnnouncement
);

router.delete(
  "/:id",
  protect,
  authorize("ADMIN", "TEACHER"),
  deleteAnnouncement
);

module.exports = router;
