// routes/notificationRoutes.js
const express = require("express");
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  getUnreceivedNotifications,
} = require("../controllers/notificationController");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", authMiddleware, getNotifications);
router.get("/unread-count", authMiddleware, getUnreadCount);
router.get("/unreceived", authMiddleware, getUnreceivedNotifications);
router.put("/:notificationId/read", authMiddleware, markAsRead);
router.put("/read-all", authMiddleware, markAllAsRead);

module.exports = router;

