# 🇨🇬 KongoPay – Monnaie électronique souveraine

**KongoPay** est une plateforme FinTech « Made in Congo » permettant l’émission et la gestion de monnaie électronique locale. Elle offre aux citoyens et commerçants un moyen sécurisé, rapide et sans frais cachés d’effectuer des paiements (P2P, QR code), et fournit aux superviseurs financiers un tableau de bord de conformité pour la lutte contre le blanchiment.

---

## 📦 Architecture du projetKongoPay/
├── frontend/
│   ├── index.html          # Portail utilisateur
│   ├── admin.html          # Tableau de bord superviseur
│   ├── style.css           # Styles personnalisés (optionnel)
│   ├── script.js           # Logique utilisateur (API, dashboard, QR)
│   └── admin.js            # Logique administrateur (conformité)
├── backend/                # (à implémenter selon vos technos)
│   ├── server.js           # API REST (Node.js/Express exemple)
│   ├── db/
│   │   ├── schema.sql      # Script complet PostgreSQL
│   │   └── seed.sql        # Données de test réalistes (Congo)
│   └── routes/             # Endpoints /auth, /wallet, /transaction, /compliance
├── README.md
└── diagramme_mcd.png       # (capture du diagramme Mermaid)---

## 🚀 Fonctionnalités principales

### Côté utilisateur (`index.html` + `script.js`)
- Inscription avec nom complet, téléphone, pièce d’identité et PIN
- Connexion sécurisée (JWT)
- Affichage du solde et de l’historique coloré (vert = validée, bleu = en cours, rouge = échouée)
- Transfert d’argent P2P vers un autre numéro de téléphone
- Paiement chez un commerçant via QR code (saisie d’un ID commerçant)
- Génération d’un QR code marchand pour recevoir des paiements
- Déconnexion

### Côté superviseur (`admin.html` + `admin.js`)
- Authentification administrateur (jeton éphémère)
- Consultation des transactions suspectes (dépassement de seuil, activité anormale)
- Blocage immédiat d’une transaction (irréversible)
- Rafraîchissement en temps réel

---

## 🛠️ Prérequis techniques

- **Base de données** : PostgreSQL 14+
- **Backend** : Node.js (Express) ou tout autre langage supportant les appels REST
- **Frontend** : Serveur web statique (GitHub Pages, Render, ou simple HTTP)
- **Navigateur** : moderne (Chrome, Firefox, Safari) – mobile first

---

## 📥 Installation et déploiement

1. **Cloner le dépôt**
   ```bash
   git clone https://github.com/votre-org/KongoPay.git
   cd KongoPay