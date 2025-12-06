const CompanyProfile = require("../models/companyProfile");
const offer = require("../models/offer");
const Swipe = require("../models/swipe");
const candidateProfile = require("../models/candidateProfile");
const { Op, Sequelize  } = require("sequelize");

exports.createOffer = async (req, res) => {
  try {
    const {
      title,
      contractType,
      sector,
      location,
      description,
      experienceLevel,
      studyLevel,
      languages,
      minSalary,
      maxSalary
    } = req.body;

    const userId = req.user.id;
    console.log(`📤 CREATE OFFER: User ID: ${userId}, Title: ${title}, Sector: ${sector}`);

    // Find the company profile associated with the logged-in user
    const profile = await CompanyProfile.findOne({ where: { userId } });
    if (!profile) {
      console.log(`❌ CREATE OFFER: Company profile not found for user ID: ${userId}`);
      return res.status(404).json({ message: "Company profile not found" });
    }

    console.log(`🔍 CREATE OFFER: Company profile ID: ${profile.id}`);

    // Create the offer with all attributes
    const newOffer = await offer.create({
      companyProfileId: profile.id,
      title,
      contractType,
      sector,
      location,
      description,
      experienceLevel,
      studyLevel,
      languages,
      minSalary,
      maxSalary
    });

    console.log(`✅ CREATE OFFER: Offer created successfully - ID: ${newOffer.id}, Company Profile ID: ${profile.id}`);
    res.status(201).json({
      message: "Offer created successfully",
      offer: newOffer
    });
  } catch (err) {
    console.error(`❌ CREATE OFFER ERROR: ${err.message}`);
    console.error(`❌ CREATE OFFER STACK: ${err.stack}`);
    res.status(500).json({ error: err.message });
  }
};
exports.getOffers = async (req, res) => {
  try {
    const {
      contractType,
      sector,
      studyLevel,
      experienceLevel,
      minSalary,
      maxSalary,
      location,
      languages,
      page = 1,
    } = req.query;

    const userId = req.user.id;
    console.log(`🔍 GET OFFERS: User ID: ${userId}, Page: ${page}`);
    console.log(`🔍 GET OFFERS: Filters - ContractType: ${contractType}, Sector: ${sector}, Location: ${location}`);

    const where = {};

    if (contractType) where.contractType = contractType;
    if (sector) where.sector = sector;
    if (studyLevel) where.studyLevel = studyLevel;
    if (experienceLevel) where.experienceLevel = experienceLevel;
    if (location) {
      where.location = { [Op.like]: `%${location}%` }; 
    }

    if (minSalary || maxSalary) {
      where[Op.and] = [];
      const salaryFilter = {};
      if (minSalary) salaryFilter.minSalary = { [Op.gte]: Number(minSalary) };
      if (maxSalary) salaryFilter.maxSalary = { [Op.lte]: Number(maxSalary) };
      where[Op.and].push(salaryFilter);
    }

    if (languages) {
      const languageArray = languages.split(",").map((lang) => lang.trim());
      where.languages = {
        [Op.or]: languageArray.map((lang) => ({ [Op.like]: `%${lang}%` })),
      };
    }
    
  
    const candidateProf = await candidateProfile.findOne({ where: { userId } });
    if (candidateProf) {
      console.log(`🔍 GET OFFERS: Candidate profile found - ID: ${candidateProf.id}`);
      
      const swipedOfferIds = await Swipe.findAll({
        where: { 
          swiperId: candidateProf.id,
          offerId: { [Op.ne]: null } 
        },
        attributes: ["offerId"],
      }).then((swipes) => swipes.map((swipe) => swipe.offerId).filter(id => id != null));
      
      console.log(`🔍 GET OFFERS: Found ${swipedOfferIds.length} swiped offer IDs`);
      
      if (swipedOfferIds.length > 0) {
        where.id = {
          [Op.notIn]: swipedOfferIds,
        };
        console.log(`🔍 GET OFFERS: Excluding ${swipedOfferIds.length} swiped offers`);
      }
    }
    const limit = 10;
    const offset = (page - 1) * limit;
    console.log(`🔍 GET OFFERS: Query where clause:`, JSON.stringify(where, null, 2));
     
    const { rows: offers, count: total } = await offer.findAndCountAll({
      where,
      limit,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: CompanyProfile,
          attributes: ['id', 'name', 'logo', 'sector', 'location'],
          required: false, // LEFT JOIN pour inclure même si pas de profil
        }
      ],
    });

    console.log(`✅ GET OFFERS: Found ${offers.length} offers (Total: ${total}), Page: ${page}/${Math.ceil(total / limit)}`);

    // Debug: Vérifier la structure des offres
    if (offers.length > 0) {
      const firstOffer = offers[0].toJSON();
      console.log('🔍 GET OFFERS DEBUG: First offer keys:', Object.keys(firstOffer));
      console.log('🔍 GET OFFERS DEBUG: First offer companyProfile:', firstOffer.companyProfile);
      if (firstOffer.CompanyProfile) {
        console.log('🔍 GET OFFERS DEBUG: First offer CompanyProfile (capitalized):', firstOffer.CompanyProfile);
      }
    }

    res.status(200).json({
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit),
      offers,
    });
  } catch (err) {
    console.error(`❌ GET OFFERS ERROR: ${err.message}`);
    console.error(`❌ GET OFFERS STACK: ${err.stack}`);
    res.status(500).json({ error: err.message });
  }
};

// Endpoint pour récupérer uniquement les offres non swipées par le candidat
exports.getNotSwipedOffers = async (req, res) => {
  try {
    const {
      contractType,
      sector,
      studyLevel,
      experienceLevel,
      minSalary,
      maxSalary,
      location,
      languages,
      page = 1,
    } = req.query;

    const userId = req.user.id;
    console.log(`🔍 GET NOT SWIPED OFFERS: User ID: ${userId}, Page: ${page}`);
    console.log(`🔍 GET NOT SWIPED OFFERS: Filters - ContractType: ${contractType}, Sector: ${sector}, Location: ${location}`);

    // Vérifier que l'utilisateur est un candidat
    const candidateProf = await candidateProfile.findOne({ where: { userId } });
    if (!candidateProf) {
      console.log(`❌ GET NOT SWIPED OFFERS: User is not a candidate - User ID: ${userId}`);
      return res.status(403).json({ message: "Only candidates can access this endpoint" });
    }

    const where = {};

    // Filtres de recherche
    if (contractType) where.contractType = contractType;
    if (sector) where.sector = sector;
    if (studyLevel) where.studyLevel = studyLevel;
    if (experienceLevel) where.experienceLevel = experienceLevel;
    if (location) {
      where.location = { [Op.like]: `%${location}%` };
    }

    if (minSalary || maxSalary) {
      where[Op.and] = [];
      const salaryFilter = {};
      if (minSalary) salaryFilter.minSalary = { [Op.gte]: Number(minSalary) };
      if (maxSalary) salaryFilter.maxSalary = { [Op.lte]: Number(maxSalary) };
      where[Op.and].push(salaryFilter);
    }

    if (languages) {
      const languageArray = languages.split(",").map((lang) => lang.trim());
      where.languages = {
        [Op.or]: languageArray.map((lang) => ({ [Op.like]: `%${lang}%` })),
      };
    }

    console.log(`🔍 GET NOT SWIPED OFFERS: Candidate profile ID: ${candidateProf.id}`);
    
    // Récupérer les IDs des offres déjà swipées par ce candidat
    console.log(`🔍 GET NOT SWIPED OFFERS: Fetching swipes for candidateProfile.id: ${candidateProf.id}`);
    const allSwipes = await Swipe.findAll({
      where: {
        swiperId: candidateProf.id,
        offerId: { [Op.ne]: null }
      },
      attributes: ["offerId", "direction", "createdAt"],
    });
    
    console.log(`🔍 GET NOT SWIPED OFFERS: Total swipes found: ${allSwipes.length}`);
    console.log(`🔍 GET NOT SWIPED OFFERS: All swipes: ${JSON.stringify(allSwipes.map(s => ({
      offerId: s.offerId,
      direction: s.direction,
      createdAt: s.createdAt
    })), null, 2)}`);
    
    const swipedOfferIds = allSwipes.map((swipe) => swipe.offerId).filter(id => id != null);
    console.log(`🔍 GET NOT SWIPED OFFERS: Swiped offer IDs (filtered): ${swipedOfferIds}`);
    console.log(`🔍 GET NOT SWIPED OFFERS: Number of swiped offers: ${swipedOfferIds.length}`);

    // Exclure les offres swipées
    if (swipedOfferIds.length > 0) {
      where.id = {
        [Op.notIn]: swipedOfferIds,
      };
      console.log(`🔍 GET NOT SWIPED OFFERS: Added filter to exclude ${swipedOfferIds.length} swiped offers`);
    } else {
      console.log(`🔍 GET NOT SWIPED OFFERS: No swiped offers to exclude`);
    }

    console.log(`🔍 GET NOT SWIPED OFFERS: Final where clause: ${JSON.stringify(where, null, 2)}`);

    const limit = 10;
    const offset = (page - 1) * limit;

    const { rows: offers, count: total } = await offer.findAndCountAll({
      where,
      limit,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: CompanyProfile,
          attributes: ['id', 'name', 'logo', 'sector', 'location'],
          required: false,
        }
      ],
    });

    console.log(`✅ GET NOT SWIPED OFFERS: Total offers found (after filter): ${total}`);
    console.log(`✅ GET NOT SWIPED OFFERS: Offers returned: ${offers.length}`);
    console.log(`✅ GET NOT SWIPED OFFERS: Offer IDs returned: ${offers.map(o => o.id)}`);

    // Vérifier si des offres swipées sont retournées par erreur
    const returnedOfferIds = offers.map(o => o.id);
    const duplicateOffers = returnedOfferIds.filter(id => swipedOfferIds.includes(id));
    if (duplicateOffers.length > 0) {
      console.error(`❌ GET NOT SWIPED OFFERS ERROR: Found swiped offers in response! Duplicate IDs: ${duplicateOffers}`);
    } else {
      console.log(`✅ GET NOT SWIPED OFFERS: No swiped offers found in response (correct)`);
    }

    res.status(200).json({
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit),
      offers,
    });
  } catch (err) {
    console.error(`❌ GET NOT SWIPED OFFERS ERROR: ${err.message}`);
    console.error(`❌ GET NOT SWIPED OFFERS STACK: ${err.stack}`);
    res.status(500).json({ error: err.message });
  }
};

// Endpoint pour récupérer les offres swipées (likées) par le candidat
exports.getSwipedOffers = async (req, res) => {
  try {
    const { page = 1 } = req.query;
    const userId = req.user.id;
    console.log(`🔍 GET SWIPED OFFERS: User ID: ${userId}, Page: ${page}`);

    // Vérifier que l'utilisateur est un candidat
    const candidateProf = await candidateProfile.findOne({ where: { userId } });
    if (!candidateProf) {
      console.log(`❌ GET SWIPED OFFERS: User is not a candidate - User ID: ${userId}`);
      return res.status(403).json({ message: "Only candidates can access this endpoint" });
    }

    console.log(`🔍 GET SWIPED OFFERS: Candidate profile ID: ${candidateProf.id}`);

    // Récupérer les IDs des offres swipées avec direction 'like'
    const swipedOffersData = await Swipe.findAll({
      where: {
        swiperId: candidateProf.id,
        offerId: { [Sequelize.Op.ne]: null },
        direction: 'like' // Seulement les offres likées
      },
      attributes: ["offerId"],
    });

    console.log(`🔍 GET SWIPED OFFERS: Found ${swipedOffersData.length} swiped offers (liked)`);

    const swipedOfferIds = swipedOffersData
      .map((swipe) => swipe.offerId)
      .filter(id => id != null);

    console.log(`🔍 GET SWIPED OFFERS: Swiped offer IDs: ${swipedOfferIds}`);

    if (swipedOfferIds.length === 0) {
      console.log(`⚠️ GET SWIPED OFFERS: No swiped offers found`);
      return res.status(200).json({
        total: 0,
        page: Number(page),
        totalPages: 0,
        offers: [],
      });
    }

    const limit = 10;
    const offset = (page - 1) * limit;

    // Récupérer les offres swipées avec le profil de l'entreprise
    const { rows: offers, count: total } = await offer.findAndCountAll({
      where: {
        id: {
          [Sequelize.Op.in]: swipedOfferIds,
        },
      },
      limit,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: CompanyProfile,
          attributes: ['id', 'name', 'logo', 'sector', 'location'],
          required: false,
        }
      ],
    });

    console.log(`✅ GET SWIPED OFFERS: Found ${offers.length} offers (Total: ${total}), Page: ${page}/${Math.ceil(total / limit)}`);

    res.status(200).json({
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit),
      offers,
    });
  } catch (err) {
    console.error(`❌ GET SWIPED OFFERS ERROR: ${err.message}`);
    console.error(`❌ GET SWIPED OFFERS STACK: ${err.stack}`);
    res.status(500).json({ error: err.message });
  }
};

// Endpoint pour récupérer les offres de l'entreprise connectée
exports.getMyOffers = async (req, res) => {
  try {
    const { page = 1 } = req.query;
    const userId = req.user.id;
    console.log(`🔍 GET MY OFFERS: User ID: ${userId}, Page: ${page}`);

    // Trouver le profil de l'entreprise associé à l'utilisateur connecté
    const companyProfile = await CompanyProfile.findOne({ where: { userId } });
    if (!companyProfile) {
      console.log(`❌ GET MY OFFERS: Company profile not found for user ID: ${userId}`);
      return res.status(404).json({ message: "Company profile not found" });
    }

    console.log(`🔍 GET MY OFFERS: Company profile ID: ${companyProfile.id}`);

    const limit = 10;
    const offset = (page - 1) * limit;

    // Récupérer uniquement les offres de cette entreprise
    const { rows: offers, count: total } = await offer.findAndCountAll({
      where: {
        companyProfileId: companyProfile.id,
      },
      limit,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: CompanyProfile,
          attributes: ['id', 'name', 'logo', 'sector', 'location'],
          required: false,
        }
      ],
    });

    console.log(`✅ GET MY OFFERS: Found ${offers.length} offers (Total: ${total}), Page: ${page}/${Math.ceil(total / limit)}`);

    res.status(200).json({
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit),
      offers,
    });
  } catch (err) {
    console.error(`❌ GET MY OFFERS ERROR: ${err.message}`);
    console.error(`❌ GET MY OFFERS STACK: ${err.stack}`);
    res.status(500).json({ error: err.message });
  }
};

