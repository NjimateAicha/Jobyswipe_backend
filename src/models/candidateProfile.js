const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const User = require("./user");

const CandidateProfile = sequelize.define("CandidateProfiles", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },
  profilePicture: { type: DataTypes.STRING, allowNull: true }, // Ancien champ, gardé pour compatibilité
  photo: { type: DataTypes.STRING, allowNull: true }, // Chemin du fichier au lieu de BLOB
  birthDate: { type: DataTypes.DATE, allowNull: false },
  city: {
    type: DataTypes.STRING,  
    allowNull: false,
  },
  skills: { type: DataTypes.TEXT },
  experience: { type: DataTypes.TEXT },
  education: { type: DataTypes.TEXT }
},
{
    timestamps: false
});

User.hasOne(CandidateProfile, { foreignKey: "userId", onDelete: "CASCADE" });
CandidateProfile.belongsTo(User, { foreignKey: "userId" });

module.exports = CandidateProfile;
