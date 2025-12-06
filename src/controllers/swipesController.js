const Swipe = require("../models/swipe");
const Match = require("../models/match");
const User = require("../models/user");
const offer = require("../models/offer");
const companyProfile = require("../models/companyProfile");
const candidateProfile = require("../models/candidateProfile");
const { Op, Sequelize  } = require("sequelize");


exports.createSwipe = async (req, res) => {
  try {
    let swiperId = req.user.id; 
    let targetId = req.params.targetId;
    const action = req.params.action;
    let targetOffer;
    let targetCompanyProfile;
    let targetCandidateProfile;

    console.log(`📤 CREATE SWIPE: Swiper User ID: ${swiperId}, Target ID: ${targetId}, Action: ${action}`);

    const swiperUser = await User.findByPk(swiperId);
    if (!swiperUser) {
      console.log(`❌ CREATE SWIPE: Swiper user not found - ID: ${swiperId}`);
      return res.status(404).json({ message: "Swiper user not found" });
    }

    console.log(`🔍 CREATE SWIPE: Swiper role: ${swiperUser.role}`);

    if (swiperUser.role == "candidate") {
      console.log(`🔍 CREATE SWIPE: Candidate swiping on offer - Offer ID: ${targetId}`);
      targetOffer = await offer.findByPk(targetId);
      if (!targetOffer) {
        console.log(`❌ CREATE SWIPE: Offer not found - ID: ${targetId}`);
        return res.status(404).json({ message: "Offer not found" });
      }
      
      targetCompanyProfile = await companyProfile.findByPk(targetOffer.companyProfileId);
      console.log(`🔍 CREATE SWIPE: Target offer company profile ID: ${targetOffer.companyProfileId}`);
      
      if (!targetCompanyProfile) {
        console.log(`❌ CREATE SWIPE: Company profile not found - ID: ${targetOffer.companyProfileId}`);
        return res.status(404).json({ message: "Company profile not found" });
      }
      
      let swiperProfile = await candidateProfile.findOne({ where: { userId: swiperId } });
      if(!swiperProfile){
        console.log(`❌ CREATE SWIPE: Swiper candidate profile not found - User ID: ${swiperId}`);
        return res.status(404).json({ message: "Swiper candidate profile not found" });
      }
      
      swiperId = swiperProfile.id;
      targetId = targetCompanyProfile.userId;
      console.log(`✅ CREATE SWIPE: Mapped IDs - Swiper Profile ID: ${swiperId}, Target User ID: ${targetId}`);

    } else if (swiperUser.role == "company") {
      console.log(`🔍 CREATE SWIPE: Company swiping on candidate - Candidate Profile ID: ${targetId}`);
      targetCandidateProfile = await candidateProfile.findByPk(targetId);
      if (!targetCandidateProfile) {
        console.log(`❌ CREATE SWIPE: Candidate profile not found - ID: ${targetId}`);
        return res.status(404).json({ message: "Candidate profile not found" });
      }
      
      let swiperProfile = await companyProfile.findOne({ where: { userId: swiperId } });
      if(!swiperProfile){
        console.log(`❌ CREATE SWIPE: Swiper company profile not found - User ID: ${swiperId}`);
        return res.status(404).json({ message: "Swiper company profile not found" });
      }
      
      swiperId = swiperProfile.id;
      targetId = targetCandidateProfile.userId;
      console.log(`✅ CREATE SWIPE: Mapped IDs - Swiper Profile ID: ${swiperId}, Target User ID: ${targetId}`);
    }

    if (!["like", "dislike"].includes(action)) {
      console.log(`❌ CREATE SWIPE: Invalid action - ${action}`);
      return res.status(400).json({ message: "Invalid action" });
    }

    const existingSwipe = await Swipe.findOne({ where: { swiperId, targetId } });
    if (existingSwipe) {
      console.log(`⚠️ CREATE SWIPE: Swipe already exists - Swiper ID: ${swiperId}, Target ID: ${targetId}`);
      return res.status(400).json({ message: "Swipe already exists" });
    }

    const newSwipe = await Swipe.create({ swiperId, targetId, direction: action, offerId: targetOffer ? targetOffer.id : null });
    console.log(`✅ CREATE SWIPE: Swipe created - ID: ${newSwipe.id}, Direction: ${action}`);

    if (action === "like") {
      console.log(`🔍 CREATE SWIPE: Checking for reciprocal like...`);
      const reciprocal = await Swipe.findOne({
        where: { swiperId: targetId, targetId: swiperId, direction: "like" },
      });

      if (reciprocal) {
        console.log(`🎉 CREATE SWIPE: Reciprocal like found! Checking for existing match...`);
        const existingMatch = await Match.findOne({
          where: {
            [Op.or]: [
              { user1Id: swiperId, user2Id: targetId },
              { user1Id: targetId, user2Id: swiperId },
            ],
          },
        });
        
        if (existingMatch) {
          console.log(`⚠️ CREATE SWIPE: Match already exists - Match ID: ${existingMatch.id}`);
          return res.json({ match: true, message: "Already matched before" });
        }
        
        try {
          const newMatch = await Match.create({ user1Id: swiperId, user2Id: targetId, offerId: targetOffer ? targetOffer.id : null });
          console.log(`🎉 CREATE SWIPE: New match created! - Match ID: ${newMatch.id}`);
          
          // Envoyer des notifications WebSocket aux deux utilisateurs
          // Note: swiperId et targetId sont maintenant les IDs de profil, on a besoin des userId
          const swiperUser = await User.findByPk(req.user.id);
          let swiperUserId = req.user.id;
          let targetUserId = targetId;
          
          // Si le swiper est un candidat, swiperId est candidateProfile.id, on a besoin du userId
          if (swiperUser.role === "candidate") {
            const swiperProfile = await candidateProfile.findByPk(swiperId);
            if (swiperProfile) swiperUserId = swiperProfile.userId;
            
            // targetId est déjà le userId de l'entreprise
            targetUserId = targetId;
          } else {
            // Si le swiper est une entreprise, swiperId est companyProfile.id
            const swiperProfile = await companyProfile.findByPk(swiperId);
            if (swiperProfile) swiperUserId = swiperProfile.userId;
            
            // targetId est le userId du candidat
            targetUserId = targetId;
          }
          
          console.log(`📤 CREATE SWIPE: Sending match notification - User1 ID: ${swiperUserId}, User2 ID: ${targetUserId}, Offer ID: ${targetOffer ? targetOffer.id : null}`);
          
          // Envoyer les notifications via WebSocket
          if (global.io) {
            const socketService = require("../services/socketService");
            await socketService.sendMatchNotification(
              global.io,
              swiperUserId,
              targetUserId,
              targetOffer ? targetOffer.id : null
            );
            console.log(`✅ CREATE SWIPE: Match notifications sent via WebSocket`);
          } else {
            console.log(`⚠️ CREATE SWIPE: WebSocket not available, skipping notification`);
          }
          
        } catch (err) {
          console.error(`❌ CREATE SWIPE ERROR: Error creating match - ${err.message}`);
          console.error(`❌ CREATE SWIPE STACK: ${err.stack}`);
        }
        return res.json({ match: true, message: "It's a match!" });
      } else {
        console.log(`ℹ️ CREATE SWIPE: No reciprocal like found`);
      }
    }

    console.log(`✅ CREATE SWIPE: Swipe recorded successfully - Match: false`);
    res.json({ match: false, message: "Swipe recorded" });
  } catch (error) {
    console.error(`❌ CREATE SWIPE ERROR: ${error.message}`);
    console.error(`❌ CREATE SWIPE STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
}