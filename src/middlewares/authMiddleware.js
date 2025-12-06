const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
  const token = req.headers["authorization"];
  console.log(`🔐 AUTH MIDDLEWARE: ${req.method} ${req.path}`);
  
  if (!token) {
    console.log(`❌ AUTH MIDDLEWARE: No token provided for ${req.method} ${req.path}`);
    return res.status(401).json({ message: "Access denied" });
  }

  try {
    const tokenValue = token.split(" ")[1];
    const decoded = jwt.verify(tokenValue, process.env.JWT_SECRET);
    req.user = decoded;
    console.log(`✅ AUTH MIDDLEWARE: Token verified for user ID: ${decoded.id}, role: ${decoded.role}`);
    next();
  } catch (err) {
    console.log(`❌ AUTH MIDDLEWARE: Token verification failed - ${err.message}`);
    res.status(401).json({ message: "unauthorized" });
  }
};

module.exports = authMiddleware;
