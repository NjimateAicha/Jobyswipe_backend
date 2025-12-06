const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const User = require("./user");

const CompanyProfile = sequelize.define("CompanyProfile", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },
  logo: { type: DataTypes.STRING, allowNull: true }, // Chemin du fichier au lieu de BLOB
  sector: { type: DataTypes.STRING },
  location: { type: DataTypes.STRING },
  shortDescription: { type: DataTypes.TEXT }
},{
    timestamps: false
});

User.hasOne(CompanyProfile, { foreignKey: "userId", onDelete: "CASCADE" });
CompanyProfile.belongsTo(User, { foreignKey: "userId" });

module.exports = CompanyProfile;
