// controllers/messageController.js
const Message = require("../models/message");
const Match = require("../models/match");
const User = require("../models/user");
const { Op } = require("sequelize");
const candidateProfile = require("../models/candidateProfile");
const companyProfile = require("../models/companyProfile");

/**
 * Récupérer les messages d'un match
 */
exports.getMessages = async (req, res) => {
  try {
    const { matchId } = req.params;
    const userId = req.user.id;
    const { page = 1, limit = 50 } = req.query;

    console.log(`🔍 GET MESSAGES: Match ID: ${matchId}, User ID: ${userId}, Page: ${page}, Limit: ${limit}`);

    // Vérifier que le match existe et que l'utilisateur en fait partie
    const match = await Match.findOne({
      where: {
        id: matchId,
        [Op.or]: [{ user1Id: userId }, { user2Id: userId }],
      },
    });

    if (!match) {
      console.log(`❌ GET MESSAGES: Match not found or unauthorized - Match ID: ${matchId}, User ID: ${userId}`);
      return res.status(404).json({ message: "Match not found or unauthorized" });
    }

    console.log(`✅ GET MESSAGES: Match found - ID: ${match.id}`);
    const offset = (page - 1) * limit;

    const { rows: messages, count } = await Message.findAndCountAll({
      where: { matchId },
      order: [["createdAt", "ASC"]], // Plus anciens en premier
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    console.log(`✅ GET MESSAGES: Found ${messages.length} messages (Total: ${count})`);

    // Enrichir les messages avec les informations de l'expéditeur
    const messagesWithSender = await Promise.all(
      messages.map(async (message) => {
        const sender = await User.findByPk(message.senderId, {
          attributes: ["id", "email", "role"],
        });

        let senderName = "Utilisateur";
        if (sender) {
          if (sender.role === "candidate") {
            const profile = await candidateProfile.findOne({ where: { userId: sender.id } });
            senderName = profile?.name || senderName;
          } else {
            const profile = await companyProfile.findOne({ where: { userId: sender.id } });
            senderName = profile?.name || senderName;
          }
        }

        return {
          ...message.toJSON(),
          senderName,
        };
      })
    );

    res.status(200).json({
      messages: messagesWithSender,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / limit),
    });
  } catch (error) {
    console.error(`❌ GET MESSAGES ERROR: ${error.message}`);
    console.error(`❌ GET MESSAGES STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Récupérer tous les matches avec le dernier message
 */
exports.getMatches = async (req, res) => {
  try {
    const userId = req.user.id;
    console.log(`🔍 GET MATCHES: User ID: ${userId}`);

    // Récupérer tous les matches de l'utilisateur
    const matches = await Match.findAll({
      where: {
        [Op.or]: [{ user1Id: userId }, { user2Id: userId }],
      },
      order: [["matchedAt", "DESC"]],
    });

    console.log(`✅ GET MATCHES: Found ${matches.length} matches for user ID: ${userId}`);

    // Pour chaque match, récupérer les informations de l'autre utilisateur et le dernier message
    const matchesWithDetails = await Promise.all(
      matches.map(async (match) => {
        const otherUserId = match.user1Id === userId ? match.user2Id : match.user1Id;
        const otherUser = await User.findByPk(otherUserId, {
          attributes: ["id", "email", "role"],
        });

        // Récupérer le profil de l'autre utilisateur pour le nom
        let otherUserName = "Utilisateur";
        if (otherUser) {
          if (otherUser.role === "candidate") {
            const profile = await candidateProfile.findOne({ where: { userId: otherUserId } });
            otherUserName = profile?.name || otherUserName;
          } else {
            const profile = await companyProfile.findOne({ where: { userId: otherUserId } });
            otherUserName = profile?.name || otherUserName;
          }
        }

        // Récupérer le dernier message
        const lastMessage = await Message.findOne({
          where: { matchId: match.id },
          order: [["createdAt", "DESC"]],
        });

        // Compter les messages non lus
        const unreadCount = await Message.count({
          where: {
            matchId: match.id,
            receiverId: userId,
            isRead: false,
          },
        });

        return {
          matchId: match.id,
          otherUser: {
            ...otherUser?.toJSON(),
            name: otherUserName,
          },
          lastMessage,
          unreadCount,
          matchedAt: match.matchedAt,
          offerId: match.offerId,
        };
      })
    );

    console.log(`✅ GET MATCHES: Returning ${matchesWithDetails.length} matches with details`);
    res.status(200).json({
      matches: matchesWithDetails,
    });
  } catch (error) {
    console.error(`❌ GET MATCHES ERROR: ${error.message}`);
    console.error(`❌ GET MATCHES STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Marquer un message comme lu
 */
exports.markAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;
    console.log(`🔄 MARK MESSAGE AS READ: Message ID: ${messageId}, User ID: ${userId}`);

    const message = await Message.findOne({
      where: {
        id: messageId,
        receiverId: userId,
      },
    });

    if (!message) {
      console.log(`❌ MARK MESSAGE AS READ: Message not found - ID: ${messageId}, User ID: ${userId}`);
      return res.status(404).json({ message: "Message not found" });
    }

    message.isRead = true;
    message.readAt = new Date();
    await message.save();

    console.log(`✅ MARK MESSAGE AS READ: Message marked as read - ID: ${messageId}`);
    res.status(200).json({
      message: "Message marked as read",
      data: message,
    });
  } catch (error) {
    console.error(`❌ MARK MESSAGE AS READ ERROR: ${error.message}`);
    console.error(`❌ MARK MESSAGE AS READ STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Marquer tous les messages d'un match comme lus
 */
exports.markAllAsRead = async (req, res) => {
  try {
    const { matchId } = req.params;
    const userId = req.user.id;
    console.log(`🔄 MARK ALL MESSAGES AS READ: Match ID: ${matchId}, User ID: ${userId}`);

    // Vérifier que le match existe et que l'utilisateur en fait partie
    const match = await Match.findOne({
      where: {
        id: matchId,
        [Op.or]: [{ user1Id: userId }, { user2Id: userId }],
      },
    });

    if (!match) {
      console.log(`❌ MARK ALL MESSAGES AS READ: Match not found or unauthorized - Match ID: ${matchId}, User ID: ${userId}`);
      return res.status(404).json({ message: "Match not found or unauthorized" });
    }

    const [updatedCount] = await Message.update(
      { isRead: true, readAt: new Date() },
      {
        where: {
          matchId,
          receiverId: userId,
          isRead: false,
        },
      }
    );

    console.log(`✅ MARK ALL MESSAGES AS READ: ${updatedCount} messages marked as read - Match ID: ${matchId}`);
    res.status(200).json({
      message: "All messages marked as read",
    });
  } catch (error) {
    console.error(`❌ MARK ALL MESSAGES AS READ ERROR: ${error.message}`);
    console.error(`❌ MARK ALL MESSAGES AS READ STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
};

