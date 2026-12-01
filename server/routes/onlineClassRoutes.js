const express = require("express");

const {
  createOnlineClass,
  getOnlineClasses,
  getOnlineClass,
  updateOnlineClass,
  deleteOnlineClass,
} = require("../controllers/onlineClassController");

const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get(
  "/",
  protect,
  authorize("ADMIN", "TEACHER", "STUDENT"),
  getOnlineClasses
);

router.get(
  "/:id",
  protect,
  authorize("ADMIN", "TEACHER", "STUDENT"),
  getOnlineClass
);

router.post(
  "/",
  protect,
  authorize("ADMIN", "TEACHER"),
  createOnlineClass
);

router.put(
  "/:id",
  protect,
  authorize("ADMIN", "TEACHER"),
  updateOnlineClass
);

router.delete(
  "/:id",
  protect,
  authorize("ADMIN", "TEACHER"),
  deleteOnlineClass
);

module.exports = router;
