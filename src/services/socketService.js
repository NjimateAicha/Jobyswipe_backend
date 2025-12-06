// services/socketService.js
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const candidateProfile = require("../models/candidateProfile");
const companyProfile = require("../models/companyProfile");

// Map pour stocker les connexions actives: userId -> socketId
const activeConnections = new Map();

/**
 * Authentifier un socket avec JWT
 */
const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace("Bearer ", "");

    if (!token) {
      return next(new Error("Authentication error: No token provided"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id);

    if (!user) {
      return next(new Error("Authentication error: User not found"));
    }

    // Attacher l'utilisateur au socket
    socket.userId = user.id;
    socket.userRole = user.role;
    socket.user = user;

    // Enregistrer la connexion
    activeConnections.set(user.id, socket.id);

    console.log(`✅ Socket authenticated: User ${user.id} (${user.role}) connected as ${socket.id}`);
    next();
  } catch (error) {
    console.error("❌ Socket authentication error:", error.message);
    next(new Error("Authentication error: Invalid token"));
  }
};

/**
 * Initialiser Socket.IO
 */
const initializeSocket = (io) => {
  // Middleware d'authentification
  io.use(authenticateSocket);

  io.on("connection", (socket) => {
    console.log(`🔌 User ${socket.userId} connected (socket: ${socket.id})`);

    // Rejoindre la room de l'utilisateur pour recevoir ses notifications
    socket.join(`user:${socket.userId}`);
    
    // Envoyer automatiquement les notifications non reçues au moment de la connexion
    (async () => {
      try {
        const Notification = require("../models/notification");
        const unreceivedNotifications = await Notification.findAll({
          where: {
            userId: socket.userId,
            isReceived: false,
          },
          order: [["createdAt", "DESC"]],
          limit: 50, // Limiter à 50 notifications pour éviter la surcharge
        });
        
        if (unreceivedNotifications.length > 0) {
          console.log(`📬 Envoi de ${unreceivedNotifications.length} notifications non reçues à User ${socket.userId}`);
          
          // Envoyer chaque notification et marquer comme reçue
          for (const notif of unreceivedNotifications) {
            socket.emit("notification", {
              id: notif.id,
              type: notif.type,
              title: notif.title,
              body: notif.body,
              data: notif.data,
              createdAt: notif.createdAt,
            });
            
            // Marquer comme reçue
            await notif.update({
              isReceived: true,
              receivedAt: new Date(),
            });
          }
          
          console.log(`✅ ${unreceivedNotifications.length} notifications marquées comme reçues pour User ${socket.userId}`);
        } else {
          console.log(`ℹ️ Aucune notification non reçue pour User ${socket.userId}`);
        }
      } catch (error) {
        console.error(`❌ Error sending unreceived notifications to User ${socket.userId}: ${error.message}`);
        console.error(`❌ Error stack: ${error.stack}`);
      }
    })();

    // Événement: Rejoindre une room de match pour la messagerie
    socket.on("join_match", async (matchId) => {
      try {
        const Match = require("../models/match");
        const match = await Match.findOne({
          where: {
            id: matchId,
            [require("sequelize").Op.or]: [
              { user1Id: socket.userId },
              { user2Id: socket.userId },
            ],
          },
        });

        if (match) {
          socket.join(`match:${matchId}`);
          console.log(`✅ User ${socket.userId} joined match room: ${matchId}`);
          socket.emit("match_joined", { matchId });
        } else {
          socket.emit("error", { message: "Match not found or unauthorized" });
        }
      } catch (error) {
        console.error("Error joining match room:", error);
        socket.emit("error", { message: "Error joining match room" });
      }
    });

    // Événement: Quitter une room de match
    socket.on("leave_match", (matchId) => {
      socket.leave(`match:${matchId}`);
      console.log(`👋 User ${socket.userId} left match room: ${matchId}`);
    });

    // Événement: Envoyer un message
    socket.on("send_message", async (data) => {
      try {
        const { matchId, content } = data;

        if (!matchId || !content || !content.trim()) {
          return socket.emit("error", { message: "Match ID and content are required" });
        }

        const Match = require("../models/match");
        const Message = require("../models/message");

        // Vérifier que le match existe et que l'utilisateur en fait partie
        const match = await Match.findOne({
          where: {
            id: matchId,
            [require("sequelize").Op.or]: [
              { user1Id: socket.userId },
              { user2Id: socket.userId },
            ],
          },
        });

        if (!match) {
          return socket.emit("error", { message: "Match not found or unauthorized" });
        }

        // Déterminer le receiver
        const receiverId = match.user1Id === socket.userId ? match.user2Id : match.user1Id;

        // Créer le message
        const message = await Message.create({
          matchId,
          senderId: socket.userId,
          receiverId,
          content: content.trim(),
          isRead: false,
        });

        // Récupérer les informations de l'expéditeur
        let senderName = "Quelqu'un";
        if (socket.userRole === "candidate") {
          const profile = await candidateProfile.findOne({ where: { userId: socket.userId } });
          senderName = profile?.name || senderName;
        } else {
          const profile = await companyProfile.findOne({ where: { userId: socket.userId } });
          senderName = profile?.name || senderName;
        }

        // Envoyer le message à tous les membres de la room du match
        io.to(`match:${matchId}`).emit("new_message", {
          message: {
            id: message.id,
            matchId: message.matchId,
            senderId: message.senderId,
            receiverId: message.receiverId,
            content: message.content,
            isRead: message.isRead,
            createdAt: message.createdAt,
            senderName,
          },
        });

        // Envoyer une notification au receiver s'il n'est pas dans la room du match
        const receiverSocketId = activeConnections.get(receiverId);
        const Notification = require("../models/notification");
        
        // Créer la notification en base de données
        const notificationBody = content.length > 100 ? content.substring(0, 100) + "..." : content;
        const notification = await Notification.create({
          userId: receiverId,
          type: "message",
          title: `Nouveau message de ${senderName}`,
          body: notificationBody,
          data: {
            matchId,
            senderId: socket.userId,
            senderName,
            messageId: message.id,
          },
          isRead: false,
          isReceived: false, // Par défaut non reçue
        });
        
        console.log(`📬 Notification de message créée en base - ID: ${notification.id}, Receiver: ${receiverId}`);

        // Envoyer via WebSocket si le receiver est connecté et n'est pas dans la room du match
        if (receiverSocketId) {
          // Vérifier si le receiver est dans la room du match
          const receiverSocket = io.sockets.sockets.get(receiverSocketId);
          if (receiverSocket && !receiverSocket.rooms.has(`match:${matchId}`)) {
            io.to(`user:${receiverId}`).emit("notification", {
              id: notification.id,
              type: "message",
              title: `Nouveau message de ${senderName}`,
              body: notificationBody,
              data: {
                matchId,
                senderId: socket.userId,
                senderName,
                messageId: message.id,
              },
              createdAt: notification.createdAt,
            });
            
            // Marquer la notification comme reçue
            await notification.update({
              isReceived: true,
              receivedAt: new Date(),
            });
            
            console.log(`📤 Notification de message envoyée via WebSocket à User ${receiverId} et marquée comme reçue`);
          } else {
            console.log(`ℹ️ Receiver ${receiverId} est dans la room du match, notification WebSocket non envoyée`);
          }
        } else {
          console.log(`ℹ️ Receiver ${receiverId} n'est pas connecté, notification sauvegardée en base uniquement`);
        }

        console.log(`💬 Message sent: User ${socket.userId} -> User ${receiverId} in match ${matchId}`);
      } catch (error) {
        console.error(`❌ SEND MESSAGE ERROR: ${error.message}`);
        console.error(`❌ SEND MESSAGE STACK: ${error.stack}`);
        socket.emit("error", { message: "Error sending message" });
      }
    });

    // Événement: Marquer les messages comme lus
    socket.on("mark_messages_read", async (matchId) => {
      try {
        const Message = require("../models/message");
        await Message.update(
          { isRead: true, readAt: new Date() },
          {
            where: {
              matchId,
              receiverId: socket.userId,
              isRead: false,
            },
          }
        );

        // Notifier les autres membres de la room
        socket.to(`match:${matchId}`).emit("messages_read", {
          matchId,
          userId: socket.userId,
        });

        console.log(`✅ Messages marked as read: User ${socket.userId} in match ${matchId}`);
      } catch (error) {
        console.error("Error marking messages as read:", error);
        socket.emit("error", { message: "Error marking messages as read" });
      }
    });

    // Événement: Typing indicator
    socket.on("typing", (data) => {
      const { matchId, isTyping } = data;
      socket.to(`match:${matchId}`).emit("user_typing", {
        userId: socket.userId,
        isTyping,
      });
    });

    // Gestion de la déconnexion
    socket.on("disconnect", () => {
      console.log(`🔌 User ${socket.userId} disconnected (socket: ${socket.id})`);
      activeConnections.delete(socket.userId);
    });
  });

  return io;
};

/**
 * Envoyer une notification de match
 */
const sendMatchNotification = async (io, user1Id, user2Id, offerId = null) => {
  try {
    console.log(`📤 SEND MATCH NOTIFICATION: User1 ID: ${user1Id}, User2 ID: ${user2Id}, Offer ID: ${offerId}`);
    
    const User = require("../models/user");
    const candidateProfile = require("../models/candidateProfile");
    const companyProfile = require("../models/companyProfile");
    const Notification = require("../models/notification");

    // Récupérer les informations des utilisateurs
    const user1 = await User.findByPk(user1Id);
    const user2 = await User.findByPk(user2Id);

    if (!user1 || !user2) {
      console.log(`❌ SEND MATCH NOTIFICATION: Users not found - User1: ${user1Id}, User2: ${user2Id}`);
      throw new Error("Users not found");
    }

    let user1Name = "Quelqu'un";
    let user2Name = "Quelqu'un";

    if (user1.role === "candidate") {
      const profile = await candidateProfile.findOne({ where: { userId: user1Id } });
      user1Name = profile?.name || user1Name;
    } else {
      const profile = await companyProfile.findOne({ where: { userId: user1Id } });
      user1Name = profile?.name || user1Name;
    }

    if (user2.role === "candidate") {
      const profile = await candidateProfile.findOne({ where: { userId: user2Id } });
      user2Name = profile?.name || user2Name;
    } else {
      const profile = await companyProfile.findOne({ where: { userId: user2Id } });
      user2Name = profile?.name || user2Name;
    }

    // Créer les notifications en base de données
    const notification1 = await Notification.create({
      userId: user1Id,
      type: "match",
      title: "🎉 C'est un match !",
      body: `Vous avez matché avec ${user2Name}`,
      data: { matchUserId: user2Id, offerId, matchUserName: user2Name },
      isRead: false,
      isReceived: false, // Par défaut non reçue
    });

    const notification2 = await Notification.create({
      userId: user2Id,
      type: "match",
      title: "🎉 C'est un match !",
      body: `Vous avez matché avec ${user1Name}`,
      data: { matchUserId: user1Id, offerId, matchUserName: user1Name },
      isRead: false,
      isReceived: false, // Par défaut non reçue
    });

    console.log(`📬 Notifications de match créées en base - ID1: ${notification1.id}, ID2: ${notification2.id}`);

    // Envoyer via WebSocket
    const notificationData1 = {
      id: notification1.id,
      type: "match",
      title: "🎉 C'est un match !",
      body: `Vous avez matché avec ${user2Name}`,
      data: { matchUserId: user2Id, offerId, matchUserName: user2Name },
      createdAt: notification1.createdAt,
    };

    const notificationData2 = {
      id: notification2.id,
      type: "match",
      title: "🎉 C'est un match !",
      body: `Vous avez matché avec ${user1Name}`,
      data: { matchUserId: user1Id, offerId, matchUserName: user1Name },
      createdAt: notification2.createdAt,
    };

    // Envoyer via WebSocket et marquer comme reçues si les utilisateurs sont connectés
    const user1SocketId = activeConnections.get(user1Id);
    const user2SocketId = activeConnections.get(user2Id);
    
    if (user1SocketId) {
      io.to(`user:${user1Id}`).emit("notification", notificationData1);
      await notification1.update({
        isReceived: true,
        receivedAt: new Date(),
      });
      console.log(`📤 Notification de match envoyée via WebSocket à User ${user1Id} et marquée comme reçue`);
    } else {
      console.log(`ℹ️ User ${user1Id} n'est pas connecté, notification sauvegardée en base uniquement`);
    }
    
    if (user2SocketId) {
      io.to(`user:${user2Id}`).emit("notification", notificationData2);
      await notification2.update({
        isReceived: true,
        receivedAt: new Date(),
      });
      console.log(`📤 Notification de match envoyée via WebSocket à User ${user2Id} et marquée comme reçue`);
    } else {
      console.log(`ℹ️ User ${user2Id} n'est pas connecté, notification sauvegardée en base uniquement`);
    }

    console.log(`📤 Notifications de match envoyées via WebSocket - User ${user1Id} <-> User ${user2Id}`);
    console.log(`🎉 Match notification sent: User ${user1Id} <-> User ${user2Id}`);
    return { success: true };
  } catch (error) {
    console.error(`❌ SEND MATCH NOTIFICATION ERROR: ${error.message}`);
    console.error(`❌ SEND MATCH NOTIFICATION STACK: ${error.stack}`);
    return { success: false, error: error.message };
  }
};

/**
 * Obtenir le nombre de connexions actives
 */
const getActiveConnectionsCount = () => {
  return activeConnections.size;
};

/**
 * Vérifier si un utilisateur est en ligne
 */
const isUserOnline = (userId) => {
  return activeConnections.has(userId);
};

module.exports = {
  initializeSocket,
  sendMatchNotification,
  getActiveConnectionsCount,
  isUserOnline,
};

