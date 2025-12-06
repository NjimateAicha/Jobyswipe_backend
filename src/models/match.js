// models/match.js
const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const offer = require("./offer");

const Match = sequelize.define("Match", {
  user1Id: { type: DataTypes.INTEGER, allowNull: false },
  user2Id: { type: DataTypes.INTEGER, allowNull: false },
  offerId: { type: DataTypes.INTEGER, references: { model: offer, key: 'id' } },
  matchedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  timestamps: false,
  indexes: [
    { unique: true, fields: ["user1Id", "user2Id"] }
  ]
});

module.exports = Match;
