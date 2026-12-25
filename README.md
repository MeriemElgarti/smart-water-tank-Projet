# 💧 Smart Water Tank Management

## 📌 Présentation du projet

**Smart Water Tank Management** est un système intelligent de surveillance et de gestion d'un réservoir d'eau basé sur l'Internet des Objets (IoT).

Ce projet permet de surveiller le niveau d'eau en temps réel, de contrôler une pompe à distance et de recevoir des alertes lorsque le niveau d'eau devient critique.

Le système utilise un ESP32 pour la communication avec le serveur via MQTT, une API REST développée avec Node.js et Express, une base de données MongoDB et une interface web développée avec React.

## 🎯 Objectifs

- Surveiller le niveau d'eau du réservoir.
- Afficher les mesures en temps réel.
- Contrôler la pompe à distance.
- Gérer automatiquement la pompe selon des seuils configurables.
- Détecter les niveaux d'eau bas et élevés.
- Détecter la déconnexion de l'ESP32.
- Consulter l'historique des mesures.
- Gérer les utilisateurs avec des rôles ADMIN et USER.
- Sécuriser les accès avec JWT et bcrypt.

## ⚙️ Technologies utilisées

| Technologie | Utilisation |
|---|---|
| ESP32 | Carte IoT |
| Arduino IDE | Programmation ESP32 |
| MQTT | Communication IoT |
| Node.js | Environnement Backend |
| Express.js | API REST |
| MongoDB | Base de données |
| Mongoose | Gestion des données |
| React.js | Interface utilisateur |
| Vite | Outil Frontend |
| JWT | Authentification |
| bcryptjs | Hachage des mots de passe |
| Git & GitHub | Gestion de versions |

## 🏗️ Architecture du projet

```text
smart-water-tank/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── models/
│   │   └── routes/
│   ├── server.js
│   ├── seed-admin.js
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── App.jsx
│   │   └── App.css
│   └── package.json
│
├── esp32/
│   └──
│
├── .gitignore
└── README.md
```

## 🚀 Fonctionnalités principales

### 1. Surveillance du réservoir
- Affichage du niveau d'eau en pourcentage.
- Visualisation des mesures en temps réel.
- Affichage de l'état de la pompe.
- Distinction entre les données réelles et simulées.

### 2. Gestion automatique de la pompe
- Mode AUTO : activation et désactivation selon les seuils configurés.
- Mode MANUAL : contrôle manuel à distance.
- Commandes transmises via MQTT.

### 3. Alertes
- Niveau d'eau faible.
- Niveau d'eau élevé.
- ESP32 hors ligne.
- Retour de connexion du dispositif.

### 4. Gestion des utilisateurs
- Authentification ADMIN et USER.
- Création et gestion des comptes utilisateurs.
- Protection des routes API.
- Gestion des permissions selon le rôle.

### 5. Historique
- Enregistrement des mesures dans MongoDB.
- Consultation de l'historique.
- Suivi des cycles de fonctionnement de la pompe.

## 🔧 Installation et lancement

### Prérequis
- Node.js
- MongoDB
- Git
- Un broker MQTT
- Arduino IDE pour l'ESP32

### 1. Cloner le projet

```bash
git clone https://github.com/MeriemElgarti/smart-water-tank-Projet.git
cd smart-water-tank-Projet
```

### 2. Installer les dépendances Backend

```bash
cd backend
npm install
```

Configurer le fichier `.env` à partir de `.env.example`, puis renseigner les paramètres nécessaires.

### 3. Lancer le Backend

```bash
node server.js
```

Le serveur démarre sur :

```text
http://localhost:3000
```

### 4. Installer et lancer le Frontend

Dans un autre terminal :

```bash
cd frontend
npm install
npm run dev
```

Ouvrir ensuite l'adresse affichée par Vite, généralement :

```text
http://localhost:5173
```

### 5. Configurer l'ESP32

- Configurer le réseau Wi-Fi.
- Configurer l'adresse du broker MQTT.
- Utiliser les topics MQTT définis dans le projet.
- Téléverser le programme sur l'ESP32.

## 🔐 Sécurité

- Authentification par JWT.
- Mots de passe protégés avec bcrypt.
- Séparation des rôles ADMIN et USER.
- Protection des routes sensibles.
- Journalisation des actions administratives.

## 👩‍💻 Réalisation

Projet réalisé dans le cadre d'un projet académique IoT.
Projet réalisé en binôme :

1.Meriem El Garti

2.Salma Hammi

Projet : Smart Water Tank Management
Domaine : Internet des Objets (IoT)

---

💧 **Smart Water Tank Management – IoT Based Water Monitoring and Control System**
## Démo vidéo
[Voir / Télécharger la vidéo IoT (v1.0-demo)](https://github.com/MeriemElgarti/smart-water-tank-Projet/releases/tag/v1.0-demo)
