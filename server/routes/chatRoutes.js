const express = require("express");

const { protect, authorize } = require("../middleware/authMiddleware");
const {
  getChatPartners,
  getConversation,
  sendMessage,
  sendGroupMessage,
} = require("../controllers/chatController");

const router = express.Router();

router.get(
  "/partners",
  protect,
  authorize("ADMIN", "TEACHER", "PARENT", "STUDENT"),
  getChatPartners
);

router.get(
  "/:partnerId",
  protect,
  authorize("ADMIN", "TEACHER", "PARENT", "STUDENT"),
  getConversation
);

router.get(
  "/group",
  protect,
  authorize("ADMIN", "TEACHER", "PARENT", "STUDENT"),
  getConversation
);

router.post(
  "/group",
  protect,
  authorize("ADMIN", "TEACHER", "PARENT", "STUDENT"),
  sendGroupMessage
);

router.post(
  "/:partnerId",
  protect,
  authorize("ADMIN", "TEACHER", "PARENT", "STUDENT"),
  sendMessage
);

module.exports = router;
