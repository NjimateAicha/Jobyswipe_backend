const express = require("express");
const { register, login } = require("../controllers/authController");
const passport = require("../config/passport");
const router = express.Router();
const jwt = require("jsonwebtoken");

// Test route
router.get("/test", (req, res) => {
  console.log("✅ Test route accessed");
  res.json({ message: "Backend is working!" });
});

router.post("/register", register);
router.post("/login", login);

router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));

router.get("/google/callback",
  passport.authenticate("google", { failureRedirect: "/auth/login-failed" }),
  (req, res) => {
    try {
      const token = jwt.sign(
        { id: req.user.id, role: req.user.role },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
      );
      
      // Rediriger vers le deep link de l'application Flutter
      const redirectUrl = process.env.OAUTH_REDIRECT_URL || "scorljob://callback";
      const deepLinkUrl = `${redirectUrl}?token=${encodeURIComponent(token)}`;
      
      console.log("🔵 Redirecting to deep link:", deepLinkUrl);
      
      // Envoyer une page HTML qui redirige vers le deep link
      // Cela fonctionne mieux que res.redirect() pour les deep links custom
      res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Redirection...</title>
          <meta http-equiv="refresh" content="0;url=${deepLinkUrl}">
          <script>
            // Tentative de redirection immédiate
            window.location.href = "${deepLinkUrl}";
            // Fallback après 1 seconde
            setTimeout(function() {
              window.location.href = "${deepLinkUrl}";
            }, 1000);
          </script>
        </head>
        <body>
          <p>Redirection vers l'application...</p>
          <p>Si la redirection ne fonctionne pas, <a href="${deepLinkUrl}">cliquez ici</a></p>
        </body>
        </html>
      `);
    } catch (error) {
      console.error("❌ Error in Google callback:", error);
      const redirectUrl = process.env.OAUTH_REDIRECT_URL || "scorljob://callback";
      const errorUrl = `${redirectUrl}?error=${encodeURIComponent("token_generation_failed")}`;
      res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Erreur</title>
          <meta http-equiv="refresh" content="0;url=${errorUrl}">
          <script>
            window.location.href = "${errorUrl}";
          </script>
        </head>
        <body>
          <p>Erreur lors de l'authentification. Redirection...</p>
          <p><a href="${errorUrl}">Cliquez ici</a></p>
        </body>
        </html>
      `);
    }
  }
);

router.get("/login-failed", (req, res) => {
  const redirectUrl = process.env.OAUTH_REDIRECT_URL || "scorljob://callback";
  const errorMessage = req.query.error || "authentication_failed";
  const errorUrl = `${redirectUrl}?error=${encodeURIComponent(errorMessage)}`;
  
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Échec de l'authentification</title>
      <meta http-equiv="refresh" content="0;url=${errorUrl}">
      <script>
        window.location.href = "${errorUrl}";
      </script>
    </head>
    <body>
      <p>Échec de l'authentification. Redirection...</p>
      <p><a href="${errorUrl}">Cliquez ici</a></p>
    </body>
    </html>
  `);
});


module.exports = router;
