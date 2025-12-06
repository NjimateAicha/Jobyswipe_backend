const express = require("express");
const authRoutes = require("./routes/authRoutes");
const session = require("express-session");
const passport = require("./config/passport");
const sequelize = require("./config/db");
const profilesRoutes = require("./routes/profileRoutes");
const userRoutes = require("./routes/userRoutes");
const offerRoutes = require("./routes/offerRoutes");
const swipeRoutes = require("./routes/swipeRoutes");
const messageRoutes = require("./routes/messageRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const offre = require("./models/offer");
const CompanyProfile = require("./models/companyProfile");
const CandidateProfile = require("./models/candidateProfile");
const User = require("./models/user");
const cors = require("cors");
const path = require("path");

const app = express();

// CORS
app.use(cors());

// Body parser - Augmenter la limite pour permettre les images base64
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging middleware
app.use((req, res, next) => {
  console.log(`📨 ${req.method} ${req.path}`);
  next();
});

app.use("/uploads", express.static(path.join(__dirname, "uploads")));


// Session only for Google OAuth
app.use(
  session({
    secret: process.env.SESSION_SECRET || "aeygy123y1", 
    resave: false,
    saveUninitialized: false,
  })
);

// Initialize Passport (only for Google OAuth)
app.use(passport.initialize());

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "ok", message: "Backend is running" });
});

// Routes
app.use("/auth", authRoutes);
app.use("/profiles", profilesRoutes);
app.use("/user",userRoutes);
app.use("/offers",offerRoutes);
app.use("/swipe", swipeRoutes);
app.use("/messages", messageRoutes);
app.use("/notifications", notificationRoutes);

console.log("✅ All routes registered successfully");

sequelize.sync({ alter: true }).then(() => console.log("✅ Tables synced"));

module.exports = app;
