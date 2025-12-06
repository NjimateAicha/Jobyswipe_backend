const express = require("express");
const { createSwipe } = require("../controllers/swipesController");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/:targetId/:action", authMiddleware, createSwipe);

module.exports = router;