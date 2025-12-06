// controllers/notificationController.js
const Notification = require("../models/notification");
const { Op } = require("sequelize");

/**
 * Récupérer les notifications de l'utilisateur
 */
exports.getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, unreadOnly = false } = req.query;

    console.log(`🔍 GET NOTIFICATIONS: User ID: ${userId}, Page: ${page}, Limit: ${limit}, UnreadOnly: ${unreadOnly}`);

    const where = { userId };
    if (unreadOnly === "true") {
      where.isRead = false;
    }

    const offset = (page - 1) * limit;

    const { rows: notifications, count } = await Notification.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    console.log(`✅ GET NOTIFICATIONS: Found ${notifications.length} notifications (Total: ${count})`);
    res.status(200).json({
      notifications,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / limit),
    });
  } catch (error) {
    console.error(`❌ GET NOTIFICATIONS ERROR: ${error.message}`);
    console.error(`❌ GET NOTIFICATIONS STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Marquer une notification comme lue
 */
exports.markAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user.id;
    console.log(`🔄 MARK NOTIFICATION AS READ: Notification ID: ${notificationId}, User ID: ${userId}`);

    const notification = await Notification.findOne({
      where: {
        id: notificationId,
        userId,
      },
    });

    if (!notification) {
      console.log(`❌ MARK NOTIFICATION AS READ: Notification not found - ID: ${notificationId}, User ID: ${userId}`);
      return res.status(404).json({ message: "Notification not found" });
    }

    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();

    console.log(`✅ MARK NOTIFICATION AS READ: Notification marked as read - ID: ${notificationId}`);
    res.status(200).json({
      message: "Notification marked as read",
      data: notification,
    });
  } catch (error) {
    console.error(`❌ MARK NOTIFICATION AS READ ERROR: ${error.message}`);
    console.error(`❌ MARK NOTIFICATION AS READ STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Marquer toutes les notifications comme lues
 */
exports.markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    console.log(`🔄 MARK ALL NOTIFICATIONS AS READ: User ID: ${userId}`);

    const [updatedCount] = await Notification.update(
      { isRead: true, readAt: new Date() },
      {
        where: {
          userId,
          isRead: false,
        },
      }
    );

    console.log(`✅ MARK ALL NOTIFICATIONS AS READ: ${updatedCount} notifications marked as read - User ID: ${userId}`);
    res.status(200).json({
      message: "All notifications marked as read",
    });
  } catch (error) {
    console.error(`❌ MARK ALL NOTIFICATIONS AS READ ERROR: ${error.message}`);
    console.error(`❌ MARK ALL NOTIFICATIONS AS READ STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Compter les notifications non lues
 */
exports.getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;
    console.log(`🔍 GET UNREAD COUNT: User ID: ${userId}`);

    const count = await Notification.count({
      where: {
        userId,
        isRead: false,
      },
    });

    console.log(`✅ GET UNREAD COUNT: Found ${count} unread notifications - User ID: ${userId}`);
    res.status(200).json({
      unreadCount: count,
    });
  } catch (error) {
    console.error(`❌ GET UNREAD COUNT ERROR: ${error.message}`);
    console.error(`❌ GET UNREAD COUNT STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
};

/**
 * Récupérer les notifications non reçues (isReceived = false)
 * Cet endpoint doit être appelé quand l'utilisateur se connecte pour récupérer les notifications manquées
 */
exports.getUnreceivedNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 50 } = req.query;

    console.log(`🔍 GET UNRECEIVED NOTIFICATIONS: User ID: ${userId}, Page: ${page}, Limit: ${limit}`);

    const offset = (page - 1) * limit;

    const { rows: notifications, count } = await Notification.findAndCountAll({
      where: {
        userId,
        isReceived: false,
      },
      order: [["createdAt", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    console.log(`✅ GET UNRECEIVED NOTIFICATIONS: Found ${notifications.length} unreceived notifications (Total: ${count})`);

    // Marquer toutes les notifications récupérées comme reçues
    if (notifications.length > 0) {
      const notificationIds = notifications.map(n => n.id);
      await Notification.update(
        { isReceived: true, receivedAt: new Date() },
        {
          where: {
            id: { [Op.in]: notificationIds },
            userId,
            isReceived: false,
          },
        }
      );
      console.log(`✅ GET UNRECEIVED NOTIFICATIONS: ${notifications.length} notifications marquées comme reçues`);
    }

    res.status(200).json({
      notifications,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / limit),
    });
  } catch (error) {
    console.error(`❌ GET UNRECEIVED NOTIFICATIONS ERROR: ${error.message}`);
    console.error(`❌ GET UNRECEIVED NOTIFICATIONS STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
};

