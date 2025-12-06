# 🔐 Guide Complet : Configuration Google OAuth pour ScorIJob

> Guide pas à pas pour configurer l'authentification Google OAuth entre votre backend Express.js et votre application Flutter.

---

## 📑 Table des matières

1. [Configuration Google Cloud Console](#1-configuration-google-cloud-console)
2. [Configuration Backend (Node.js + Express)](#2-configuration-backend-nodejs--express)
3. [Configuration Flutter](#3-configuration-flutter)
4. [Tests et Vérification](#4-tests-et-vérification)
5. [Troubleshooting](#5-troubleshooting)

---

## 1. Configuration Google Cloud Console

### Étape 1.1 : Créer un Projet Google Cloud

1. **Accédez à** : https://console.cloud.google.com/
2. **Connectez-vous** avec votre compte Google
3. **Cliquez** sur le sélecteur de projet (en haut à gauche, à côté de "Google Cloud")
4. **Cliquez** sur "**New Project**" (Nouveau projet)
5. **Remplissez** :
   - **Project name** : `ScorIJob` (ou autre nom de votre choix)
   - **Organization** : Laissez par défaut si vous n'en avez pas
6. **Cliquez** sur "**Create**" (Créer)
7. **Attendez** quelques secondes que le projet se crée
8. **Sélectionnez** votre nouveau projet dans le sélecteur

---

### Étape 1.2 : Activer l'API Google+

1. Dans le menu de gauche (☰) : **APIs & Services** → **Library**
2. Dans la barre de recherche, tapez : `Google+ API`
3. **Cliquez** sur "**Google+ API**"
4. **Cliquez** sur le bouton "**Enable**" (Activer)
5. Attendez que l'activation soit terminée

> ⚠️ **Note** : Cette API est nécessaire pour récupérer le profil utilisateur (email, nom)

---

### Étape 1.3 : Configurer l'écran de consentement OAuth

1. **Menu gauche** : **APIs & Services** → **OAuth consent screen**

2. **Type d'utilisateur** :
   - ✅ Sélectionnez : `External` (Externe)
   - **Cliquez** : "**Create**" (Créer)

3. **Informations sur l'application (Étape 1/4)** :
   ```
   App name:                    ScorIJob
   User support email:          votre.email@gmail.com
   App logo:                    (Optionnel)
   Application home page:       (Optionnel)
   Application privacy policy:  (Optionnel)
   Application terms of service:(Optionnel)
   Authorized domains:          (Laissez vide pour le moment)
   Developer contact:           votre.email@gmail.com
   ```
   - **Cliquez** : "**Save and Continue**"

4. **Scopes - Autorisations (Étape 2/4)** :
   - **Cliquez** : "**Add or Remove Scopes**"
   - **Cochez les scopes suivants** :
     - ✅ `.../auth/userinfo.email` - Voir votre adresse e-mail
     - ✅ `.../auth/userinfo.profile` - Voir vos informations personnelles
   - **Cliquez** : "**Update**"
   - **Cliquez** : "**Save and Continue**"

5. **Test users (Étape 3/4)** :
   - **Cliquez** : "**Add Users**"
   - **Entrez** votre adresse email Google (pour pouvoir tester)
   - **Cliquez** : "**Add**"
   - **Cliquez** : "**Save and Continue**"

6. **Summary - Résumé (Étape 4/4)** :
   - **Vérifiez** toutes les informations
   - **Cliquez** : "**Back to Dashboard**"

---

### Étape 1.4 : Créer les identifiants OAuth 2.0

1. **Menu gauche** : **APIs & Services** → **Credentials**
2. **Cliquez** : "**Create Credentials**" → **OAuth client ID**
3. **Remplissez le formulaire** :
   ```
   Application type:    Web application
   Name:                ScorIJob Web Client
   ```

4. **Authorized JavaScript origins** (Origines autorisées) :
   ```
   http://localhost:3000
   http://192.168.0.103:3000
   ```
   
5. **Authorized redirect URIs** (URI de redirection autorisées) :
   ```
   http://localhost:3000/auth/google/callback
   http://192.168.0.103:3000/auth/google/callback
   ```
   > ⚠️ **Important** : Vous ajouterez l'URL ngrok plus tard

6. **Cliquez** : "**Create**"

7. **📝 NOTEZ VOS IDENTIFIANTS** :
   Une fenêtre popup s'ouvre avec :
   ```
   Your Client ID:     1095930332201-xxxxxxxxxxxxxx.apps.googleusercontent.com
   Your Client Secret: GOCSPX-xxxxxxxxxxxxxx
   ```
   
   **⚠️ SAUVEGARDEZ** ces informations, vous en aurez besoin !

---

## 2. Configuration Backend (Node.js + Express)

### Étape 2.1 : Installer et lancer ngrok

**ngrok** permet d'exposer votre serveur local sur Internet (nécessaire car Google n'accepte pas les IP privées comme `192.168.x.x`).

#### Installation ngrok :

**Option A : Téléchargement manuel**
1. Allez sur : https://ngrok.com/download
2. Téléchargez pour Windows
3. Extrayez `ngrok.exe` dans un dossier
4. Ajoutez le dossier au PATH (optionnel)

**Option B : Avec Chocolatey**
```bash
choco install ngrok
```

#### Lancer ngrok :

Ouvrez un **nouveau terminal PowerShell** et exécutez :

```bash
ngrok http 3000
```

Vous verrez :
```
ngrok                                                                   

Session Status                online
Account                       Free (Limit: 1 connection)
Version                       3.x.x
Region                        United States (us)
Latency                       45ms
Web Interface                 http://127.0.0.1:4040
Forwarding                    https://xxxxxx-xxxxxxx-xxxxxx.ngrok-free.dev -> http://localhost:3000

Connections                   ttl     opn     rt1     rt5     p50     p90
                              0       0       0.00    0.00    0.00    0.00
```

**📝 COPIEZ** cette URL : `https://xxxxxx-xxxxxxx-xxxxxx.ngrok-free.dev`

> ⚠️ **Important** : Gardez ce terminal **ouvert**. Si vous fermez ngrok, l'URL changera !

---

### Étape 2.2 : Ajouter l'URL ngrok dans Google Cloud Console

Retournez sur https://console.cloud.google.com/

1. **APIs & Services** → **Credentials**
2. **Cliquez** sur votre **OAuth 2.0 Client ID** (ScorIJob Web Client)
3. **Authorized redirect URIs** → **+ Add URI** :
   ```
   https://VOTRE_URL_NGROK.ngrok-free.dev/auth/google/callback
   ```
   Exemple :
   ```
   https://marisol-unprovidential-preconcertedly.ngrok-free.dev/auth/google/callback
   ```

4. **Cliquez** : "**Save**" (Sauvegarder)

---

### Étape 2.3 : Configurer le fichier `.env`

Dans votre projet backend `ScorIJob_back/`, créez ou modifiez le fichier `.env` :

```env
# ===========================================
# DATABASE CONFIGURATION
# ===========================================
DB_HOST=localhost
DB_USER=root
DB_PASS=
DB_NAME=scrolJob

# ===========================================
# GOOGLE OAUTH CONFIGURATION
# ===========================================
# Copiez depuis Google Cloud Console
GOOGLE_CLIENT_ID=1095930332201-xxxxxxxxxxxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxx

# URL de callback - Utilisez l'URL ngrok
GOOGLE_CALLBACK_URL=https://VOTRE_URL_NGROK.ngrok-free.dev/auth/google/callback

# ===========================================
# JWT CONFIGURATION
# ===========================================
JWT_SECRET=supersecretkey
JWT_EXPIRES_IN=7d

# ===========================================
# SERVER CONFIGURATION
# ===========================================
PORT=3000

# ===========================================
# OAUTH REDIRECT (Flutter Deep Link)
# ===========================================
# URL vers laquelle rediriger après authentification Google
OAUTH_REDIRECT_URL=scorljob://callback
```

**⚠️ Remplacez** :
- `GOOGLE_CLIENT_ID` : Votre vrai Client ID depuis Google Cloud Console
- `GOOGLE_CLIENT_SECRET` : Votre vrai Client Secret depuis Google Cloud Console
- `VOTRE_URL_NGROK` : Votre vraie URL ngrok (sans le `https://` ni `/`)

**Exemple complet** :
```env
GOOGLE_CLIENT_ID=1095930332201-db5cp88efgj1gi69hkdd70ophsq80e47.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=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
GOOGLE_CALLBACK_URL=https://marisol-unprovidential-preconcertedly.ngrok-free.dev/auth/google/callback
OAUTH_REDIRECT_URL=scorljob://callback
```

---

### Étape 2.4 : Vérifier la structure du Backend

Votre projet backend devrait avoir cette structure :

```
ScorIJob_back/
├── .env                          ← Configuration
├── package.json
├── server.js                     ← Point d'entrée
├── src/
│   ├── app.js                    ← Configuration Express + Passport
│   ├── config/
│   │   ├── db.js                 ← Connexion base de données
│   │   └── passport.js           ← Configuration Passport Google OAuth
│   ├── controllers/
│   │   ├── authController.js     ← Logique register/login
│   │   └── profileController.js
│   ├── models/
│   │   ├── user.js               ← Modèle User (avec googleId)
│   │   ├── candidateProfile.js
│   │   └── companyProfile.js
│   ├── routes/
│   │   ├── authRoutes.js         ← Routes OAuth (/auth/google)
│   │   └── profileRoutes.js
│   └── middlewares/
│       └── authMiddleware.js
```

**Fichiers clés déjà configurés** (par mes modifications précédentes) :

✅ `src/models/user.js` - Ajout de `googleId` et `provider`  
✅ `src/config/passport.js` - Configuration Passport avec Google Strategy  
✅ `src/routes/authRoutes.js` - Routes `/auth/google` et `/auth/google/callback`  
✅ `src/app.js` - Session + Passport initialisé + routes `/health` et `/`  
✅ `server.js` - Serveur qui écoute sur `0.0.0.0` (accessible réseau)

---

### Étape 2.5 : Installer les dépendances

Si ce n'est pas déjà fait :

```bash
cd ScorIJob_back
npm install
```

Les packages nécessaires sont :
- `express` - Framework web
- `passport` - Authentification
- `passport-google-oauth20` - Stratégie Google OAuth
- `jsonwebtoken` - Génération de tokens JWT
- `bcryptjs` - Hashage de mots de passe
- `dotenv` - Variables d'environnement
- `sequelize` - ORM pour MySQL
- `mysql2` - Driver MySQL
- `express-session` - Gestion des sessions
- `cors` - Cross-Origin Resource Sharing

---

### Étape 2.6 : Démarrer le serveur Backend

```bash
npm start
```

**Résultat attendu** :
```
[dotenv@17.2.3] injecting env (11) from .env

🚀 Server running on:
   - Local:   http://localhost:3000
   - Network: http://192.168.0.103:3000

📱 Flutter app should connect to: http://192.168.0.103:3000

✅ Database connected
✅ Tables synced
```

---

## 3. Configuration Flutter

### Étape 3.1 : Modifier la configuration

Créez ou modifiez `lib/config/app_config.dart` :

```dart
class AppConfig {
  // URL ngrok pour l'authentification Google OAuth
  static const String backendBaseUrl = 'https://VOTRE_URL_NGROK.ngrok-free.dev';
  
  // Endpoints
  static const String healthEndpoint = '/health';
  static const String googleAuthEndpoint = '/auth/google';
  static const String loginEndpoint = '/auth/login';
  static const String registerEndpoint = '/auth/register';
  
  // Timeout
  static const Duration connectionTimeout = Duration(seconds: 10);
}
```

**⚠️ Remplacez** `VOTRE_URL_NGROK` par votre vraie URL ngrok.

**Exemple** :
```dart
static const String backendBaseUrl = 'https://marisol-unprovidential-preconcertedly.ngrok-free.dev';
```

---

### Étape 3.2 : Configurer le Deep Link Android

Modifiez `android/app/src/main/AndroidManifest.xml` :

Trouvez la section `<activity android:name=".MainActivity" ...>` et ajoutez l'intent-filter :

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application>
        <activity
            android:name=".MainActivity"
            android:launchMode="singleTop"
            android:theme="@style/LaunchTheme"
            ...>
            
            <!-- Intent filter existant -->
            <intent-filter>
                <action android:name="android.intent.action.MAIN"/>
                <category android:name="android.intent.category.LAUNCHER"/>
            </intent-filter>
            
            <!-- ✅ AJOUTEZ CE BLOC POUR LE DEEP LINK -->
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <!-- Deep link pour récupérer le token après OAuth -->
                <data android:scheme="scorljob" android:host="callback" />
            </intent-filter>
            
        </activity>
    </application>
</manifest>
```

---

### Étape 3.3 : Installer les packages Flutter

```bash
flutter pub add uni_links url_launcher http
```

**Packages** :
- `uni_links` : Pour écouter les deep links
- `url_launcher` : Pour ouvrir le navigateur
- `http` : Pour les requêtes HTTP

---

### Étape 3.4 : Exemple de code Flutter

**Service d'authentification Google** (`lib/services/google_auth_service.dart`) :

```dart
import 'package:uni_links/uni_links.dart';
import 'package:url_launcher/url_launcher.dart';
import 'dart:async';
import '../config/app_config.dart';

class GoogleAuthService {
  StreamSubscription? _linkSubscription;
  
  /// Initie l'authentification Google OAuth
  Future<void> loginWithGoogle() async {
    try {
      // 1. Écouter le deep link pour récupérer le token
      _listenForCallback();
      
      // 2. Ouvrir le navigateur vers l'endpoint OAuth
      final url = Uri.parse('${AppConfig.backendBaseUrl}${AppConfig.googleAuthEndpoint}');
      
      if (await canLaunchUrl(url)) {
        await launchUrl(
          url,
          mode: LaunchMode.externalApplication, // Ouvre dans le navigateur
        );
      } else {
        throw Exception('Impossible d\'ouvrir le navigateur');
      }
    } catch (e) {
      print('❌ Erreur lors de l\'ouverture de Google OAuth: $e');
      rethrow;
    }
  }
  
  /// Écoute le callback après authentification Google
  void _listenForCallback() {
    _linkSubscription = linkStream.listen((String? link) {
      if (link != null && link.startsWith('scorljob://callback')) {
        _handleCallback(link);
      }
    }, onError: (err) {
      print('❌ Erreur deep link: $err');
    });
  }
  
  /// Traite le callback avec le token
  void _handleCallback(String link) {
    final uri = Uri.parse(link);
    final token = uri.queryParameters['token'];
    final error = uri.queryParameters['error'];
    
    if (token != null) {
      print('✅ Token reçu: ${token.substring(0, 20)}...');
      // TODO: Sauvegarder le token et naviguer vers la page d'accueil
      _saveTokenAndNavigate(token);
    } else if (error != null) {
      print('❌ Erreur OAuth: $error');
      // TODO: Afficher un message d'erreur à l'utilisateur
    }
    
    // Arrêter l'écoute après avoir reçu le callback
    _linkSubscription?.cancel();
  }
  
  /// Sauvegarde le token et navigue
  void _saveTokenAndNavigate(String token) {
    // TODO: Implémenter la sauvegarde du token (SharedPreferences, SecureStorage)
    // TODO: Décoder le JWT pour récupérer les infos utilisateur
    // TODO: Naviguer vers la page d'accueil
  }
  
  /// Nettoyer les ressources
  void dispose() {
    _linkSubscription?.cancel();
  }
}
```

**Page de connexion** (`lib/pages/login_page.dart`) :

```dart
import 'package:flutter/material.dart';
import '../services/google_auth_service.dart';

class LoginPage extends StatefulWidget {
  @override
  _LoginPageState createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final GoogleAuthService _googleAuthService = GoogleAuthService();
  
  @override
  void dispose() {
    _googleAuthService.dispose();
    super.dispose();
  }
  
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Connexion')),
      body: Center(
        child: ElevatedButton.icon(
          icon: Icon(Icons.login),
          label: Text('Continuer avec Google'),
          onPressed: () async {
            await _googleAuthService.loginWithGoogle();
          },
        ),
      ),
    );
  }
}
```

---

## 4. Tests et Vérification

### Test 4.1 : Vérifier que ngrok fonctionne

Dans votre navigateur, testez :

```
https://VOTRE_URL_NGROK.ngrok-free.dev/health
```

**Résultat attendu** :
```json
{
  "status": "ok",
  "message": "Backend is running",
  "timestamp": "2024-10-08T12:34:56.789Z"
}
```

---

### Test 4.2 : Tester Google OAuth dans le navigateur

Dans votre navigateur :

```
https://VOTRE_URL_NGROK.ngrok-free.dev/auth/google
```

**Ce qui devrait se passer** :
1. ✅ Vous êtes redirigé vers la page de connexion Google
2. ✅ Vous vous connectez avec votre compte Google
3. ✅ Vous autorisez l'application ScorIJob
4. ✅ Vous êtes redirigé vers `scorljob://callback?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`
5. ⚠️ Le navigateur affiche une erreur "Impossible d'ouvrir ce lien" (c'est **normal**, l'app Flutter n'est pas lancée)

**Vérifiez les logs du backend** :
```
📨 GET /auth/google
📨 GET /auth/google/callback
🔵 Google OAuth callback received
📝 Creating new user from Google OAuth
✅ New user created: 1
✅ Google authentication successful for user: votre@email.com
🔵 Redirecting to: scorljob://callback?token=eyJhbG...
```

---

### Test 4.3 : Tester depuis Flutter

1. **Lancez l'app Flutter** :
   ```bash
   flutter run
   ```

2. **Dans l'app, cliquez sur "Continuer avec Google"**

3. **Le navigateur s'ouvre** → Connexion Google

4. **Après connexion** :
   - ✅ Le navigateur se ferme automatiquement
   - ✅ L'app Flutter reprend le focus
   - ✅ Le token est récupéré
   - ✅ L'utilisateur est connecté

**Logs Flutter attendus** :
```
I/flutter: ✅ Token reçu: eyJhbGciOiJIUzI1NiIsI...
```

---

### Test 4.4 : Vérifier la base de données

Dans MySQL :

```sql
USE scrolJob;

-- Vérifier que l'utilisateur est créé
SELECT * FROM Users;
```

**Résultat attendu** :
```
+----+------------------+----------+----------+-----------+----------+------------+---------------------+---------------------+
| id | email            | password | role     | googleId  | provider | createdAt  | updatedAt           |
+----+------------------+----------+----------+-----------+----------+------------+---------------------+
| 1  | votre@gmail.com  | NULL     | candidate| 123456789 | google   | 2024-10-08 | 2024-10-08 12:34:56 |
+----+------------------+----------+----------+-----------+----------+------------+---------------------+
```

---

## 5. Troubleshooting

### ❌ Erreur : "redirect_uri_mismatch"

**Problème** : Google rejette la requête car l'URL de callback n'est pas autorisée.

**Solution** :
1. Vérifiez dans Google Cloud Console → Credentials
2. Assurez-vous que l'URL ngrok est **exactement** la même :
   ```
   https://votre-url.ngrok-free.dev/auth/google/callback
   ```
3. Vérifiez le fichier `.env` :
   ```env
   GOOGLE_CALLBACK_URL=https://votre-url.ngrok-free.dev/auth/google/callback
   ```
4. Redémarrez le serveur backend

---

### ❌ Backend non accessible depuis Flutter

**Problème** : `TimeoutException: Future not completed`

**Solutions** :
1. **Vérifiez que ngrok est lancé** :
   ```bash
   ngrok http 3000
   ```

2. **Testez l'URL ngrok dans le navigateur** :
   ```
   https://votre-url.ngrok-free.dev/health
   ```

3. **Vérifiez que le serveur backend tourne** :
   ```bash
   npm start
   ```

4. **Vérifiez la configuration Flutter** :
   ```dart
   static const String backendBaseUrl = 'https://votre-url.ngrok-free.dev';
   ```

---

### ❌ Le navigateur ne se ferme pas après OAuth

**Problème** : Après la connexion Google, le navigateur reste ouvert.

**Solutions** :
1. **Vérifiez le Deep Link dans AndroidManifest.xml** :
   ```xml
   <data android:scheme="scorljob" android:host="callback" />
   ```

2. **Vérifiez que `uni_links` est bien configuré** :
   ```bash
   flutter pub add uni_links
   ```

3. **Vérifiez le backend** :
   ```env
   OAUTH_REDIRECT_URL=scorljob://callback
   ```

4. **Testez le deep link manuellement** :
   ```bash
   adb shell am start -W -a android.intent.action.VIEW -d "scorljob://callback?token=test"
   ```

---

### ❌ Erreur : "Invalid token"

**Problème** : Le token JWT ne peut pas être vérifié.

**Solutions** :
1. **Vérifiez que `JWT_SECRET` est identique** dans le backend
2. **Vérifiez que le token n'est pas expiré** (durée : 1 jour)
3. **Décodez le token pour vérifier son contenu** :
   Allez sur https://jwt.io/ et collez le token

---

### ❌ ngrok : "ERR_NGROK_3200"

**Problème** : ngrok affiche une page d'avertissement.

**Solution** :
1. Créez un compte gratuit sur https://ngrok.com/
2. Obtenez votre token d'authentification
3. Configurez ngrok :
   ```bash
   ngrok config add-authtoken VOTRE_TOKEN
   ```
4. Relancez ngrok :
   ```bash
   ngrok http 3000
   ```

---

### ❌ Base de données : "ER_BAD_FIELD_ERROR"

**Problème** : Les nouvelles colonnes `googleId` et `provider` n'existent pas.

**Solution** :
1. Le backend devrait les créer automatiquement avec `sequelize.sync({ alter: true })`
2. Sinon, créez-les manuellement :
   ```sql
   USE scrolJob;
   
   ALTER TABLE Users 
   ADD COLUMN googleId VARCHAR(255) UNIQUE NULL,
   ADD COLUMN provider VARCHAR(255) DEFAULT 'local',
   MODIFY COLUMN password VARCHAR(255) NULL;
   ```

---

## 📊 Checklist Complète

### Backend :
- [ ] Projet Google Cloud créé
- [ ] Google+ API activée
- [ ] OAuth consent screen configuré (External)
- [ ] OAuth Client ID créé (Web application)
- [ ] Client ID et Client Secret copiés
- [ ] ngrok installé et lancé (`ngrok http 3000`)
- [ ] URL ngrok copiée
- [ ] URL ngrok ajoutée dans Google Cloud Console (Authorized redirect URIs)
- [ ] Fichier `.env` configuré avec :
  - [ ] `GOOGLE_CLIENT_ID`
  - [ ] `GOOGLE_CLIENT_SECRET`
  - [ ] `GOOGLE_CALLBACK_URL` (URL ngrok)
  - [ ] `OAUTH_REDIRECT_URL=scorljob://callback`
- [ ] Dépendances installées (`npm install`)
- [ ] Serveur démarré (`npm start`)
- [ ] Base de données connectée
- [ ] Tables synchronisées
- [ ] `/health` accessible via ngrok
- [ ] `/auth/google` redirige vers Google

### Flutter :
- [ ] `backendBaseUrl` configuré avec l'URL ngrok
- [ ] Deep link configuré dans `AndroidManifest.xml`
- [ ] Packages installés :
  - [ ] `uni_links`
  - [ ] `url_launcher`
  - [ ] `http`
- [ ] Service Google OAuth créé
- [ ] Listener de deep link configuré
- [ ] App lancée (`flutter run`)
- [ ] Bouton "Continuer avec Google" fonctionne
- [ ] Navigateur s'ouvre et se ferme après OAuth
- [ ] Token récupéré dans Flutter

---

## 📞 Support

Si vous rencontrez des problèmes :

1. **Vérifiez les logs** :
   - Backend : Console du terminal
   - Flutter : Console de debug
   - ngrok : Interface web sur http://127.0.0.1:4040

2. **Testez chaque étape indépendamment** :
   - Backend seul (`/health`)
   - Google OAuth dans le navigateur
   - Deep link avec ADB
   - Application Flutter complète

3. **Variables d'environnement** :
   - Vérifiez que le `.env` est bien chargé
   - Utilisez `console.log(process.env.GOOGLE_CLIENT_ID)` pour déboguer

---

## 🎉 Conclusion

Une fois toutes les étapes complétées, votre application aura :

✅ Authentification Google OAuth fonctionnelle  
✅ Backend Express.js avec Passport  
✅ Deep linking Flutter pour récupérer le token  
✅ Base de données MySQL avec utilisateurs Google  
✅ Tokens JWT pour les sessions  

**Bon développement ! 🚀**

---

*Document créé le 08/10/2024 pour le projet ScorIJob*

