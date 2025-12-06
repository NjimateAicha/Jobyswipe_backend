const CandidateProfile = require("../models/candidateProfile");
const CompanyProfile = require("../models/companyProfile");
const User = require("../models/user");
const cities = require("../models/cities");
const Swipe = require("../models/swipe");
const { saveBase64Image, deleteImageFile } = require("../utils/imageUtils");
const path = require("path");
const { Op, Sequelize } = require("sequelize");

exports.createCandidateProfile = async (req, res) => {
  try {
    const { name, photo, birthDate, city, skills, experience, education } = req.body;
    const userId = req.user.id;
    console.log(`📤 CREATE CANDIDATE PROFILE: User ID: ${userId}, Name: ${name}`);
    
    let photoPath = null;

    // Gérer la photo : soit depuis req.file (multipart), soit depuis req.body (base64)
    if (req.file) {
      console.log(`📷 CREATE CANDIDATE PROFILE: Photo uploaded via multipart - ${req.file.filename}`);
      photoPath = `/uploads/profile_pics/${req.file.filename}`;
    } else if (photo) {
      console.log(`📷 CREATE CANDIDATE PROFILE: Processing base64 photo`);
      photoPath = await saveBase64Image(photo, 'profile_pics');
      console.log(`📷 CREATE CANDIDATE PROFILE: Photo saved to ${photoPath}`);
    }

    const profile = await CandidateProfile.create({
      userId: req.user.id,
      name, photo: photoPath, birthDate, city, skills, experience, education
    });
    
    console.log(`✅ CREATE CANDIDATE PROFILE: Profile created successfully - ID: ${profile.id}, User ID: ${userId}`);
    const plainProfile = profile.toJSON();
    res.status(201).json({ message: "Candidate profile created", profile: plainProfile });
  } catch (err) {
    console.error(`❌ CREATE CANDIDATE PROFILE ERROR: ${err.message}`);
    console.error(`❌ CREATE CANDIDATE PROFILE STACK: ${err.stack}`);
    res.status(500).json({ error: err.message });
  }
};

exports.updateCandidateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      name,
      photo,
      birthDate,
      city,
      skills,
      experience,
      education,
    } = req.body;

    console.log(`🔄 UPDATE CANDIDATE PROFILE: User ID: ${userId}`);
    const profile = await CandidateProfile.findOne({ where: { userId } });
    if (!profile) {
      console.log(`❌ UPDATE CANDIDATE PROFILE: Profile not found for user ID: ${userId}`);
      return res.status(404).json({ message: "Candidate profile not found" });
    }

    console.log(`🔍 UPDATE CANDIDATE PROFILE: Found profile ID: ${profile.id}`);
    let photoPath = profile.photo; // Garder l'ancienne photo par défaut
    
    // Gérer la photo : soit depuis req.file (multipart), soit depuis req.body (base64)
    if (req.file) {
      console.log(`📷 UPDATE CANDIDATE PROFILE: New photo uploaded via multipart - ${req.file.filename}`);
      // Supprimer l'ancienne photo si elle existe
      if (profile.photo) {
        console.log(`🗑️ UPDATE CANDIDATE PROFILE: Deleting old photo: ${profile.photo}`);
        deleteImageFile(profile.photo);
      }
      photoPath = `/uploads/profile_pics/${req.file.filename}`;
    } else if (photo) {
      console.log(`📷 UPDATE CANDIDATE PROFILE: Processing new base64 photo`);
      // Supprimer l'ancienne photo si elle existe
      if (profile.photo) {
        console.log(`🗑️ UPDATE CANDIDATE PROFILE: Deleting old photo: ${profile.photo}`);
        deleteImageFile(profile.photo);
      }
      photoPath = await saveBase64Image(photo, 'profile_pics');
      console.log(`📷 UPDATE CANDIDATE PROFILE: New photo saved to ${photoPath}`);
    }

    // Update profile fields
    await profile.update({
      name: name ?? profile.name,
      birthDate: birthDate ?? profile.birthDate,
      city: city ?? profile.city,
      skills: skills ?? profile.skills,
      experience: experience ?? profile.experience,
      education: education ?? profile.education,
      photo: photoPath,
    });

    console.log(`✅ UPDATE CANDIDATE PROFILE: Profile updated successfully - ID: ${profile.id}`);
    const plainProfile = profile.toJSON();
    res.json({ message: "Profile updated successfully", data: plainProfile });
  } catch (error) {
    console.error(`❌ UPDATE CANDIDATE PROFILE ERROR: ${error.message}`);
    console.error(`❌ UPDATE CANDIDATE PROFILE STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
};

exports.deleteCandidateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    console.log(`🗑️ DELETE CANDIDATE PROFILE: User ID: ${userId}`);
    
    const profile = await CandidateProfile.findOne({ where: { userId } });
    if (!profile) {
      console.log(`⚠️ DELETE CANDIDATE PROFILE: Profile not found, deleting user only - User ID: ${userId}`);
      await User.destroy({ where: { id: userId } });
      return res.status(404).json({ message: "user deleted successfully" });
    }
    
    console.log(`🔍 DELETE CANDIDATE PROFILE: Found profile ID: ${profile.id}`);
    
    // Supprimer le fichier photo si il existe
    if (profile.photo) {
      console.log(`🗑️ DELETE CANDIDATE PROFILE: Deleting photo: ${profile.photo}`);
      deleteImageFile(profile.photo);
    }
    
    await profile.destroy();
    console.log(`✅ DELETE CANDIDATE PROFILE: Profile deleted - ID: ${profile.id}`);
    
    await User.destroy({ where: { id: userId } });
    console.log(`✅ DELETE CANDIDATE PROFILE: User deleted - ID: ${userId}`);
    
    res.json({ message: "Candidate profile deleted successfully" });
  } catch (error) {
    console.error(`❌ DELETE CANDIDATE PROFILE ERROR: ${error.message}`);
    console.error(`❌ DELETE CANDIDATE PROFILE STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
};

exports.createCompanyProfile = async (req, res) => {
  try {
    const { name, logo, sector, location, shortDescription } = req.body;
    const userId = req.user.id;
    console.log(`📤 CREATE COMPANY PROFILE: User ID: ${userId}, Name: ${name}, Sector: ${sector}`);
    
    let logoPath = null;

    // Gérer le logo : soit depuis req.file (multipart), soit depuis req.body (base64)
    if (req.file) {
      console.log(`📷 CREATE COMPANY PROFILE: Logo uploaded via multipart - ${req.file.filename}`);
      logoPath = `/uploads/profile_pics/${req.file.filename}`;
    } else if (logo) {
      console.log(`📷 CREATE COMPANY PROFILE: Processing base64 logo`);
      logoPath = await saveBase64Image(logo, 'profile_pics');
      console.log(`📷 CREATE COMPANY PROFILE: Logo saved to ${logoPath}`);
    }
    
    const profile = await CompanyProfile.create({
      userId: req.user.id,
      name, logo: logoPath, sector, location, shortDescription
    });
    
    console.log(`✅ CREATE COMPANY PROFILE: Profile created successfully - ID: ${profile.id}, User ID: ${userId}`);
    const plainProfile = profile.toJSON();
    res.status(201).json({ message: "Company profile created", profile: plainProfile });
  } catch (err) {
    console.error(`❌ CREATE COMPANY PROFILE ERROR: ${err.message}`);
    console.error(`❌ CREATE COMPANY PROFILE STACK: ${err.stack}`);
    res.status(500).json({ error: err.message });
  }
};

exports.updateCompanyProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, logo, sector, location, shortDescription } = req.body;

    console.log(`🔄 UPDATE COMPANY PROFILE: User ID: ${userId}`);
    const profile = await CompanyProfile.findOne({ where: { userId } });
    if (!profile) {
      console.log(`❌ UPDATE COMPANY PROFILE: Profile not found for user ID: ${userId}`);
      return res.status(404).json({ message: "Company profile not found" });
    }

    console.log(`🔍 UPDATE COMPANY PROFILE: Found profile ID: ${profile.id}`);
    let logoPath = profile.logo; // Garder l'ancien logo par défaut
    
    // Gérer le logo : soit depuis req.file (multipart), soit depuis req.body (base64)
    if (req.file) {
      console.log(`📷 UPDATE COMPANY PROFILE: New logo uploaded via multipart - ${req.file.filename}`);
      // Supprimer l'ancien logo si il existe
      if (profile.logo) {
        console.log(`🗑️ UPDATE COMPANY PROFILE: Deleting old logo: ${profile.logo}`);
        deleteImageFile(profile.logo);
      }
      logoPath = `/uploads/profile_pics/${req.file.filename}`;
    } else if (logo) {
      console.log(`📷 UPDATE COMPANY PROFILE: Processing new base64 logo`);
      // Supprimer l'ancien logo si il existe
      if (profile.logo) {
        console.log(`🗑️ UPDATE COMPANY PROFILE: Deleting old logo: ${profile.logo}`);
        deleteImageFile(profile.logo);
      }
      logoPath = await saveBase64Image(logo, 'profile_pics');
      console.log(`📷 UPDATE COMPANY PROFILE: New logo saved to ${logoPath}`);
    }

    await profile.update({
      name: name ?? profile.name,
      sector: sector ?? profile.sector,
      location: location ?? profile.location,
      shortDescription: shortDescription ?? profile.shortDescription,
      logo: logoPath,
    });

    console.log(`✅ UPDATE COMPANY PROFILE: Profile updated successfully - ID: ${profile.id}`);
    const plainProfile = profile.toJSON();
    res.json({ message: "Company profile updated successfully", data: plainProfile });
  } catch (error) {
    console.error(`❌ UPDATE COMPANY PROFILE ERROR: ${error.message}`);
    console.error(`❌ UPDATE COMPANY PROFILE STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
};

exports.deleteCompanyProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    console.log(`🗑️ DELETE COMPANY PROFILE: User ID: ${userId}`);
    
    const profile = await CompanyProfile.findOne({ where: { userId } });
    if (!profile) {
      console.log(`⚠️ DELETE COMPANY PROFILE: Profile not found, deleting user only - User ID: ${userId}`);
      await User.destroy({ where: { id: userId } });
      return res.status(404).json({ message: "user deleted successfully" });
    }
    
    console.log(`🔍 DELETE COMPANY PROFILE: Found profile ID: ${profile.id}`);
    
    // Supprimer le fichier logo si il existe
    if (profile.logo) {
      console.log(`🗑️ DELETE COMPANY PROFILE: Deleting logo: ${profile.logo}`);
      deleteImageFile(profile.logo);
    }
    
    await profile.destroy();
    console.log(`✅ DELETE COMPANY PROFILE: Profile deleted - ID: ${profile.id}`);
    
    await User.destroy({ where: { id: userId } });
    console.log(`✅ DELETE COMPANY PROFILE: User deleted - ID: ${userId}`);
    
    res.json({ message: "Company profile deleted successfully" });
  } catch (error) {
    console.error(`❌ DELETE COMPANY PROFILE ERROR: ${error.message}`);
    console.error(`❌ DELETE COMPANY PROFILE STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
};

exports.getCandidateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    console.log(`🔍 GET CANDIDATE PROFILE: User ID: ${userId}`);
    
    const profile = await CandidateProfile.findOne({ where: { userId } });
    if (!profile) {
      console.log(`❌ GET CANDIDATE PROFILE: Profile not found for user ID: ${userId}`);
      return res.status(404).json({ message: "Profile not found" });
    }
    
    console.log(`✅ GET CANDIDATE PROFILE: Profile found - ID: ${profile.id}`);
    const plainProfile = profile.toJSON(); 
    plainProfile.age = getAge(profile.birthDate);
    
    // Le photo est maintenant un chemin de fichier, pas besoin de conversion
    // Il sera accessible via /uploads/profile_pics/filename.jpg

    res.json(plainProfile);
  } catch (err) {
    console.error(`❌ GET CANDIDATE PROFILE ERROR: ${err.message}`);
    console.error(`❌ GET CANDIDATE PROFILE STACK: ${err.stack}`);
    res.status(500).json({ error: err.message });
  }
};

exports.getCompanyProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    console.log(`🔍 GET COMPANY PROFILE: User ID: ${userId}`);
    
    const profile = await CompanyProfile.findOne({ where: { userId } });   
    if (!profile) {
      console.log(`❌ GET COMPANY PROFILE: Profile not found for user ID: ${userId}`);
      return res.status(404).json({ message: "Profile not found" });
    }
    
    console.log(`✅ GET COMPANY PROFILE: Profile found - ID: ${profile.id}`);
    const plainProfile = profile.toJSON();
    // Le logo est maintenant un chemin de fichier, pas besoin de conversion
    // Il sera accessible via /uploads/profile_pics/filename.jpg
    
    res.json(plainProfile);
  } catch (err) {
    console.error(`❌ GET COMPANY PROFILE ERROR: ${err.message}`);
    console.error(`❌ GET COMPANY PROFILE STACK: ${err.stack}`);
    res.status(500).json({ error: err.message });
  }
};

exports.isProfileExist = async (req, res) => {
  try {
    const userId = req.user.id;
    console.log(`🔍 CHECK PROFILE EXIST: User ID: ${userId}`);
    
    const companyProfile = await CompanyProfile.findOne({ where: { userId } });
    const candidateProfile = await CandidateProfile.findOne({ where: { userId } });

    const exists = !!(companyProfile || candidateProfile);
    console.log(`✅ CHECK PROFILE EXIST: Profile exists: ${exists} for user ID: ${userId}`);
    return res.json({ exists }); // send { exists: true } or { exists: false }
  } catch (err) {
    console.error(`❌ CHECK PROFILE EXIST ERROR: ${err.message}`);
    console.error(`❌ CHECK PROFILE EXIST STACK: ${err.stack}`);
    res.status(500).json({ error: err.message });
  }
};

exports.getCandidates = async (req, res) => {
  try {
    const { page = 1 } = req.query;
    const limit = 10;
    const offset = (page - 1) * limit;

    console.log(`🔍 GET CANDIDATES: Page: ${page}, Limit: ${limit}, Offset: ${offset}`);
    const where = {};

    const { rows: candidates, count: total } = await CandidateProfile.findAndCountAll({
      where,
      limit,
      offset,
    });

    console.log(`✅ GET CANDIDATES: Found ${candidates.length} candidates (Total: ${total})`);

    // Calculer l'âge pour chaque candidat
    const candidatesWithAge = candidates.map(candidate => {
      const plainCandidate = candidate.toJSON();
      // Le photo est maintenant un chemin de fichier, pas besoin de conversion
      // Calculer l'âge si birthDate existe
      if (candidate.birthDate) {
        plainCandidate.age = getAge(candidate.birthDate);
      }
      return plainCandidate;
    });

    res.status(200).json({
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit),
      candidates: candidatesWithAge,
    });
  } catch (err) {
    console.error("Error fetching candidates:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.uploadProfilePic = async (req, res) => {
  try {
    const userId = req.user.id; 
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const filePath = `/uploads/profile_pics/${req.file.filename}`;

    if(req.user.role === "candidate"){
      await CandidateProfile.update({ profilePicture: filePath }, { where: { userId } });
    } else if (req.user.role === "company"){
      await CompanyProfile.update({ logo: filePath }, { where: { userId } });
    }
    
    res.status(200).json({
      message: "Profile picture uploaded successfully",
      imageUrl: filePath,
    });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.getCandidateNotSwiped = async (req, res) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    console.log(`🔍 GET CANDIDATE NOT SWIPED: User ID: ${userId}, Page: ${page}, Limit: ${limit}`);
     
    const companyProfile = await CompanyProfile.findOne({
      where: { userId }
    });

    if (!companyProfile) {
      console.log(`❌ GET CANDIDATE NOT SWIPED: Company profile not found for user ID: ${userId}`);
      return res.status(404).json({ message: "Company profile not found" });
    }

    console.log(`🔍 GET CANDIDATE NOT SWIPED: Company profile ID: ${companyProfile.id}`);
     
    // Récupérer les targetId des swipes (qui sont des userId de candidats)
    const swipedCandidateUserIds = await Swipe.findAll({
      where: { swiperId: companyProfile.id },
      attributes: ["targetId"]
    }).then(swipes => swipes.map(s => s.targetId));

    console.log(`🔍 GET CANDIDATE NOT SWIPED: Found ${swipedCandidateUserIds.length} swiped candidate user IDs`);
   
    const filter = {};
    // Exclure les candidats swipés en utilisant userId (car targetId dans Swipe = userId du candidat)
    if (swipedCandidateUserIds.length > 0) {
      filter.userId = { [Sequelize.Op.notIn]: swipedCandidateUserIds };
    }

     
    const { count, rows: candidates } = await CandidateProfile.findAndCountAll({
      where: filter,
      limit,
      offset
    });

    console.log(`✅ GET CANDIDATE NOT SWIPED: Found ${candidates.length} candidates (Total: ${count})`);

    return res.status(200).json({
      currentPage: page,
      totalPages: Math.ceil(count / limit),
      totalCandidates: count,
      data: candidates
    });

  } catch (err) {
    console.error(`❌ GET CANDIDATE NOT SWIPED ERROR: ${err.message}`);
    console.error(`❌ GET CANDIDATE NOT SWIPED STACK: ${err.stack}`);
    res.status(500).json({ error: err.message });
  }
};

exports.getSwipedCandidates = async (req, res) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    console.log(`🔍 GET SWIPED CANDIDATES: User ID: ${userId}, Page: ${page}, Limit: ${limit}`);
     
    const companyProfile = await CompanyProfile.findOne({
      where: { userId }
    });

    if (!companyProfile) {
      console.log(`❌ GET SWIPED CANDIDATES: Company profile not found for user ID: ${userId}`);
      return res.status(404).json({ message: "Company profile not found" });
    }

    console.log(`🔍 GET SWIPED CANDIDATES: Company profile ID: ${companyProfile.id}`);
  
    // Récupérer les targetId des swipes avec direction 'like' (qui sont des userId de candidats)
    const swipedCandidateUserIds = await Swipe.findAll({
      where: { 
        swiperId: companyProfile.id,
        direction: 'like' // Seulement les candidats likés
      },
      attributes: ["targetId"]
    }).then(swipes => swipes.map(s => s.targetId));

    console.log(`🔍 GET SWIPED CANDIDATES: Found ${swipedCandidateUserIds.length} swiped candidate user IDs (liked)`);

    if (swipedCandidateUserIds.length === 0) {
      console.log(`⚠️ GET SWIPED CANDIDATES: No swiped candidates found`);
      return res.status(200).json({
        currentPage: page,
        totalPages: 0,
        totalCandidates: 0,
        data: []
      });
    }

    // Chercher les profils candidats par userId (car targetId dans Swipe = userId du candidat)
    const { count, rows: candidates } = await CandidateProfile.findAndCountAll({
      where: {
        userId: { [Sequelize.Op.in]: swipedCandidateUserIds }
      },
      limit,
      offset
    });

    console.log(`✅ GET SWIPED CANDIDATES: Found ${candidates.length} candidates (Total: ${count})`);

    // Calculer l'âge pour chaque candidat et formater les données
    const candidatesWithAge = candidates.map(candidate => {
      const plainCandidate = candidate.toJSON();
      // Calculer l'âge si birthDate existe
      if (candidate.birthDate) {
        plainCandidate.age = getAge(candidate.birthDate);
      }
      return plainCandidate;
    });

    return res.status(200).json({
      currentPage: page,
      totalPages: Math.ceil(count / limit),
      totalCandidates: count,
      data: candidatesWithAge
    });

  } catch (err) {
    console.error(`❌ GET SWIPED CANDIDATES ERROR: ${err.message}`);
    console.error(`❌ GET SWIPED CANDIDATES STACK: ${err.stack}`);
    res.status(500).json({ error: err.message });
  }
};



function getAge(dateString) {
    var today = new Date();
    var birthDate = new Date(dateString);
    var age = today.getFullYear() - birthDate.getFullYear();
    var m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
  
    
    return age;
}

exports.getCities = async (req, res) => {
  try {
    

    // Run raw SQL query
    const allCities = await cities.sequelize.query("SELECT City FROM Cities");

    res.json(allCities[0]);
  } catch (err) {
    console.error("Error fetching cities:", err);
    res.status(500).json({ error: err.message });
  }
};