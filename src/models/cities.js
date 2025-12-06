const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const City = sequelize.define("City",
  {
    No: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    City: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    Population: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    Province: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    Region: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    tableName: "Cities",
    timestamps: false, // disable createdAt/updatedAt
  }
);

module.exports = City;