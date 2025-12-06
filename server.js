require("dotenv").config();
const app = require("./src/app");
const os = require("os");
const http = require("http");
const { Server } = require("socket.io");
const socketService = require("./src/services/socketService");

const PORT = process.env.PORT || 3400;
const HOST = "0.0.0.0"; // Écouter sur toutes les interfaces réseau

// Créer le serveur HTTP
const server = http.createServer(app);

// Initialiser Socket.IO
const io = new Server(server, {
  cors: {
    origin: "*", // En production, spécifiez les origines autorisées
    methods: ["GET", "POST"],
    credentials: true,
  },
  transports: ["websocket", "polling"],
});

// Initialiser le service Socket.IO
socketService.initializeSocket(io);

// Exporter io pour utilisation dans d'autres modules
global.io = io;

// Fonction pour obtenir toutes les adresses IP disponibles
function getAllIPAddresses() {
  const interfaces = os.networkInterfaces();
  const addresses = [];
  
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === "IPv4" && !iface.internal) {
        addresses.push({
          interface: name,
          address: iface.address
        });
      }
    }
  }
  return addresses;
}

// Fonction pour obtenir l'adresse IP principale (première trouvée)
function getPrimaryIPAddress() {
  const addresses = getAllIPAddresses();
  return addresses.length > 0 ? addresses[0].address : "localhost";
}

server.listen(PORT, HOST, () => {
  const allAddresses = getAllIPAddresses();
  const primaryIP = getPrimaryIPAddress();
  
  console.log(`\n🚀 Server running on:`);
  console.log(`   - Local:   http://localhost:${PORT}`);
  console.log(`   - WebSocket: ws://localhost:${PORT}`);
  
  if (allAddresses.length > 0) {
    console.log(`   - Network interfaces available:`);
    allAddresses.forEach((addr, index) => {
      const marker = index === 0 ? " (PRIMARY)" : "";
      console.log(`     • ${addr.interface}: http://${addr.address}:${PORT}${marker}`);
      console.log(`       WebSocket: ws://${addr.address}:${PORT}${marker}`);
    });
    console.log(`\n📱 Flutter app should connect to:`);
    console.log(`   - HTTP: http://${primaryIP}:${PORT}`);
    console.log(`   - WebSocket: ws://${primaryIP}:${PORT}`);
  } else {
    console.log(`   - Network: http://${primaryIP}:${PORT}`);
    console.log(`   - WebSocket: ws://${primaryIP}:${PORT}`);
    console.log(`\n📱 Flutter app should connect to:`);
    console.log(`   - HTTP: http://${primaryIP}:${PORT}`);
    console.log(`   - WebSocket: ws://${primaryIP}:${PORT}`);
  }
  
  console.log(`\n✅ Socket.IO initialized and ready for connections`);
});