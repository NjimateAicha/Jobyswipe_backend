const express = require("express");
const { createCandidateProfile, createCompanyProfile, getCandidateProfile, getCompanyProfile, isProfileExist , getCities, updateCandidateProfile, updateCompanyProfile, deleteCandidateProfile, deleteCompanyProfile, getCandidates, uploadProfilePic, getCandidateNotSwiped, getSwipedCandidates} = require("../controllers/profileController");
const authMiddleware = require("../middlewares/authMiddleware");
const upload = require("../middlewares/upload");

const router = express.Router();

router.post("/candidate", authMiddleware, createCandidateProfile);
router.post("/company", authMiddleware, createCompanyProfile);
router.put("/updateCandidateProfile", authMiddleware, updateCandidateProfile);
router.put("/updateCompanyProfile", authMiddleware, updateCompanyProfile);
router.delete("/deleteCandidateProfile", authMiddleware, deleteCandidateProfile);
router.delete("/deleteCompanyProfile", authMiddleware, deleteCompanyProfile);
router.get("/candidateProfile", authMiddleware, getCandidateProfile);
router.get("/candidateProfileNotswiped", authMiddleware, getCandidateNotSwiped);
router.get("/swipedCandidates", authMiddleware, getSwipedCandidates);
router.get("/companyProfile", authMiddleware, getCompanyProfile);
router.get("/isProfileExist", authMiddleware, isProfileExist);
router.get("/getCandidates",authMiddleware,getCandidates);
router.get("/getCities",authMiddleware,getCities)
router.post("/upload-profile", upload.single("profilePic"),  uploadProfilePic);
module.exports = router;
