const express = require("express");

const {
  createEvent,
  getCalendarEvents,
  updateEvent,
  deleteEvent,
} = require("../controllers/calendarController");

const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get(
  "/",
  protect,
  authorize("ADMIN", "TEACHER", "STUDENT", "PARENT"),
  getCalendarEvents
);

router.post(
  "/",
  protect,
  authorize("ADMIN", "TEACHER"),
  createEvent
);

router.put(
  "/:id",
  protect,
  authorize("ADMIN", "TEACHER"),
  updateEvent
);

router.delete(
  "/:id",
  protect,
  authorize("ADMIN", "TEACHER"),
  deleteEvent
);

module.exports = router;
