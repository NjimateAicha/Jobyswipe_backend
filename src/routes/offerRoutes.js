const express = require("express");
const { createOffer, getOffers, getNotSwipedOffers, getSwipedOffers, getMyOffers } = require("../controllers/offerController");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

// Offer routes
router.post("/createOffer", authMiddleware, createOffer);
router.post("/getOffers", authMiddleware, getOffers);
router.get("/getNotSwipedOffers", authMiddleware, getNotSwipedOffers);
router.get("/getSwipedOffers", authMiddleware, getSwipedOffers);
router.get("/getMyOffers", authMiddleware, getMyOffers);

console.log("✅ Offer routes registered: /createOffer, /getOffers, /getNotSwipedOffers, /getSwipedOffers, /getMyOffers");

module.exports = router;    