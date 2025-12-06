const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const companyProfile = require("./companyProfile");

const offer = sequelize.define("offer", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING, allowNull: false },
  contractType: { type: DataTypes.STRING },
  sector: { type: DataTypes.STRING },
  location: { type: DataTypes.STRING },
  description: { type: DataTypes.TEXT },
  experienceLevel: { type: DataTypes.STRING },
  studyLevel: { type: DataTypes.STRING },
  languages: { type: DataTypes.STRING },
  minSalary: { type: DataTypes.FLOAT },
  maxSalary: { type: DataTypes.FLOAT },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
},{
    timestamps: true
});

companyProfile.hasMany(offer, { foreignKey: "companyProfileId", onDelete: "CASCADE" });
offer.belongsTo(companyProfile, { foreignKey: "companyProfileId" });

module.exports = offer;