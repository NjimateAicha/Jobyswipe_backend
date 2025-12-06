const express = require("express");
const { getUser,modifyUserRole } = require("../controllers/userController");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();
router.get("/:id", authMiddleware, getUser);
router.put("/:id/role", authMiddleware, modifyUserRole);

module.exports = router;    