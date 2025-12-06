# Configuration WebSocket avec Socket.IO

## Installation

```bash
npm install socket.io
```

## Variables de configuration

Aucune variable d'environnement supplémentaire n'est nécessaire. Le système utilise le même JWT_SECRET que l'authentification REST.

## Architecture

### 1. Modèles de base de données

- **Message** : Stocke les messages entre utilisateurs matchés
- **Notification** : Stocke les notifications pour chaque utilisateur

### 2. Service WebSocket (`src/services/socketService.js`)

Gère :
- Authentification des connexions WebSocket avec JWT
- Rooms par utilisateur (`user:userId`) pour les notifications
- Rooms par match (`match:matchId`) pour la messagerie
- Événements en temps réel

### 3. Routes REST

#### Messages (`/messages`)
- `GET /messages/matches` - Récupérer tous les matches avec dernier message
- `GET /messages/:matchId` - Récupérer les messages d'un match (pagination)
- `PUT /messages/:messageId/read` - Marquer un message comme lu
- `PUT /messages/match/:matchId/read-all` - Marquer tous les messages d'un match comme lus

#### Notifications (`/notifications`)
- `GET /notifications` - Récupérer les notifications (pagination, filtre unread)
- `GET /notifications/unread-count` - Compter les notifications non lues
- `GET /notifications/unreceived` - Récupérer les notifications non reçues (`isReceived = false`) et les marquer comme reçues
- `PUT /notifications/:notificationId/read` - Marquer une notification comme lue
- `PUT /notifications/read-all` - Marquer toutes les notifications comme lues

## Événements WebSocket (côté client)

### Connexion

```javascript
const socket = io('ws://your-server:3400', {
  auth: {
    token: 'your-jwt-token'
  },
  transports: ['websocket', 'polling']
});
```

### Événements émis par le client

1. **join_match** - Rejoindre une room de match
   ```javascript
   socket.emit('join_match', matchId);
   ```

2. **leave_match** - Quitter une room de match
   ```javascript
   socket.emit('leave_match', matchId);
   ```

3. **send_message** - Envoyer un message
   ```javascript
   socket.emit('send_message', {
     matchId: 1,
     content: 'Message text'
   });
   ```

4. **mark_messages_read** - Marquer les messages comme lus
   ```javascript
   socket.emit('mark_messages_read', matchId);
   ```

5. **typing** - Indicateur de frappe
   ```javascript
   socket.emit('typing', {
     matchId: 1,
     isTyping: true
   });
   ```

### Événements reçus par le client

1. **match_joined** - Confirmation de rejoindre un match
   ```javascript
   socket.on('match_joined', (data) => {
     console.log('Joined match:', data.matchId);
   });
   ```

2. **new_message** - Nouveau message reçu
   ```javascript
   socket.on('new_message', (data) => {
     console.log('New message:', data.message);
   });
   ```

3. **notification** - Nouvelle notification
   ```javascript
   socket.on('notification', (data) => {
     console.log('Notification:', data);
     // data.type: 'match' | 'message' | 'offer' | 'system'
     // data.title: string
     // data.body: string
     // data.data: object (données supplémentaires)
   });
   ```

4. **messages_read** - Messages marqués comme lus par l'autre utilisateur
   ```javascript
   socket.on('messages_read', (data) => {
     console.log('Messages read:', data);
   });
   ```

5. **user_typing** - Indicateur de frappe de l'autre utilisateur
   ```javascript
   socket.on('user_typing', (data) => {
     console.log('User typing:', data.userId, data.isTyping);
   });
   ```

6. **error** - Erreur
   ```javascript
   socket.on('error', (error) => {
     console.error('Socket error:', error.message);
   });
   ```

## Exemple d'utilisation complète (Flutter/Dart)

```dart
import 'package:socket_io_client/socket_io_client.dart' as IO;

// Connexion
final socket = IO.io(
  'http://your-server:3400',
  IO.OptionBuilder()
    .setTransports(['websocket', 'polling'])
    .setAuth({'token': jwtToken})
    .build(),
);

// Écouter les événements
socket.onConnect((_) {
  print('Connected to WebSocket');
});

socket.on('notification', (data) {
  print('Notification: $data');
});

socket.on('new_message', (data) {
  print('New message: $data');
});

// Rejoindre un match
socket.emit('join_match', matchId);

// Envoyer un message
socket.emit('send_message', {
  'matchId': matchId,
  'content': 'Hello!'
});
```

## Notifications automatiques

Les notifications sont envoyées automatiquement via WebSocket **ET sauvegardées en base de données** dans les cas suivants :

### 1. **Notification de Match** 🎉
Quand deux utilisateurs se matchent :
- **Type**: `match`
- **Titre**: "🎉 C'est un match !"
- **Body**: "Vous avez matché avec [Nom]"
- **Data**: 
  ```json
  {
    "matchUserId": 123,
    "offerId": 456,
    "matchUserName": "Nom de l'autre utilisateur"
  }
  ```
- **Envoi**: Les deux utilisateurs reçoivent la notification
- **Sauvegarde**: Notification créée en base pour chaque utilisateur

### 2. **Notification de Message** 💬
Quand un utilisateur envoie un message (seulement si le destinataire n'est pas dans la room du match) :
- **Type**: `message`
- **Titre**: "Nouveau message de [Nom de l'expéditeur]"
- **Body**: "[Contenu du message]" (tronqué à 100 caractères)
- **Data**: 
  ```json
  {
    "matchId": 789,
    "senderId": 123,
    "senderName": "Nom de l'expéditeur",
    "messageId": 101
  }
  ```
- **Envoi**: Seulement si le destinataire est connecté et n'est pas dans la room du match
- **Sauvegarde**: Notification créée en base même si l'utilisateur n'est pas connecté
- **isReceived**: 
  - `false` par défaut lors de la création
  - `true` quand la notification est envoyée via WebSocket
  - Si l'utilisateur n'est pas connecté, reste `false` jusqu'à ce qu'il se connecte et récupère les notifications non reçues

### 3. **Récupération des notifications non reçues** 📬
Quand un utilisateur se connecte via WebSocket ou appelle l'endpoint `/notifications/unreceived` :
- Toutes les notifications avec `isReceived = false` sont envoyées
- Les notifications sont automatiquement marquées comme reçues (`isReceived = true`)
- L'utilisateur peut ainsi récupérer les notifications manquées pendant son absence

## Personnalisation

### Modifier les messages de notification
Éditez le fichier `src/services/socketService.js` :
- `sendMatchNotification()` : Messages de match

### Modifier les routes
Éditez les fichiers dans `src/routes/` :
- `messageRoutes.js` : Routes de messagerie
- `notificationRoutes.js` : Routes de notifications

### Modifier les modèles de base de données
Éditez les fichiers dans `src/models/` :
- `message.js` : Structure des messages
- `notification.js` : Structure des notifications

## Dépannage

### Erreur "Authentication error"
- Vérifiez que le token JWT est valide
- Vérifiez que le token est envoyé dans `auth.token` lors de la connexion

### Les messages ne sont pas reçus
- Vérifiez que vous avez rejoint la room du match avec `join_match`
- Vérifiez les logs du serveur pour les erreurs

### Connexion WebSocket échoue
- Vérifiez que le serveur écoute sur le bon port
- Vérifiez les paramètres CORS dans `server.js`
- Vérifiez que le firewall autorise les connexions WebSocket

## Performance

- Les connexions sont stockées en mémoire (Map)
- Les rooms sont gérées automatiquement par Socket.IO
- Les messages sont persistés en base de données
- Les notifications sont envoyées en temps réel via WebSocket et stockées en base

