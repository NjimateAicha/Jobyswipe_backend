// routes/messageRoutes.js
const express = require("express");
const {
  getMessages,
  getMatches,
  markAsRead,
  markAllAsRead,
} = require("../controllers/messageController");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/matches", authMiddleware, getMatches);
router.get("/:matchId", authMiddleware, getMessages);
router.put("/:messageId/read", authMiddleware, markAsRead);
router.put("/match/:matchId/read-all", authMiddleware, markAllAsRead);

module.exports = router;

