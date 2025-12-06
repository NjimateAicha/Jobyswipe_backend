const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const companyProfile = require("./companyProfile");
const offer = require("./offer");


const Swipe = sequelize.define('Swipe', {
  swiperId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  targetId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  direction: {
    type: DataTypes.ENUM('like', 'dislike'),
    allowNull: false,
  },
  offerId: {
    type: DataTypes.INTEGER,
    references: { model: offer, key: 'id' },
    allowNull: true, // Permettre null pour les swipes entreprise-candidat (sans offre)
  }
}, {
  timestamps: true,
  indexes: [
    {
      unique: true,
      fields: ['swiperId', 'targetId']
    }
  ]
});

module.exports = Swipe;