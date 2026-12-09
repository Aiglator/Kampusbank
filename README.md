# KampusBank

Application web bancaire pour la banque fictive **KampusBank** : les clients gèrent leurs comptes et opérations en ligne, les administrateurs supervisent l'ensemble du système.

Projet Node.js / Express (API, dossier `back/`) + HTML / CSS / JavaScript (interface, dossier `maquette/`) — EEMI.

---

## Stack technique

| Couche | Technologies |
|---|---|
| Front-end | HTML, CSS, JavaScript (modules ES, `fetch`), sans framework |
| Back-end | Node.js, Express 5 (API REST JSON), TypeScript exécuté avec tsx |
| Base de données | MySQL 8 via Prisma (schéma, migrations, requêtes) |
| NoSQL | MongoDB (journal d'activité, facultatif) |
| Sécurité | bcrypt, express-session (sessions en MySQL), csrf-sync, express-rate-limit, helmet, zod |

**Une seule application, une seule origine** : Express sert l'API sous `/api` et l'interface (`maquette/`) en fichiers statiques. Le cookie de session et le jeton CSRF fonctionnent donc sans CORS.

**MySQL et MongoDB**
- **MySQL** contient toutes les données bancaires (utilisateurs, comptes, transactions, sessions) : relations, contraintes et transactions SQL.
- **MongoDB** contient le journal d'activité (connexions, opérations, actions admin) : des événements sans schéma fixe, ajoutés en continu et jamais modifiés. S'il n'est pas lancé, l'application fonctionne normalement et la page « Journal » l'indique.

---

## Prérequis

- Node.js **20.19** ou plus récent
- MySQL **8.0.16** ou plus récent (nécessaire pour les contraintes `CHECK`)
- Docker (facultatif, pour MongoDB)

---

## Installation

```bash
git clone https://github.com/Aiglator/Kampusbank.git
cd Kampusbank/back
npm install
cp .env.example .env
npm run db:generate   # génère le client Prisma (src/generated/, non versionné)
```

Renseigner ensuite `back/.env` :

| Variable | Rôle |
|---|---|
| `K_BACK_DATABASE_URL` | URL MySQL, ex. `mysql://root:motdepasse@localhost:3306/kampusbank` |
| `K_BACK_SESSION_SECRET` | 32 caractères minimum : `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `K_BACK_PORT` | Port HTTP (3000 par défaut) |
| `K_BACK_MONGO_URL` | Facultatif : `mongodb://127.0.0.1:27017/kampusbank` |

### MongoDB (facultatif)

À la racine du projet :

```bash
docker compose up -d
```

Le fichier `docker-compose.yml` lance l'image officielle `mongo:7` sur `127.0.0.1:27017` avec un volume persistant.

---

## Base de données

Toutes les commandes Prisma se lancent depuis `back/`.

```bash
cd back

# 1. Créer la base et les tables (migrations de back/prisma/migrations)
npm run db:migrate

# 2. Contraintes CHECK et ON UPDATE que Prisma ne génère pas
npx prisma db execute --file ../prisma/extra.sql

# 3. Insérer les données de test (seed Prisma : back/prisma/seed.ts)
npm run db:seed
```

Le seed est réexécutable : il vide les tables puis réinsère 10 utilisateurs (1 admin, 9 clients), 16 comptes (courant, Livret A, PEL, dont 1 bloqué et 1 PEL à 0 €) et 39 transactions sur environ 3 mois. Chaque solde correspond exactement au cumul des transactions du compte. Le même jeu de données existe en SQL pur dans `prisma/seed.sql` (livrable).

`prisma/extra.sql` ajoute ce que Prisma ne sait pas générer :
- les contraintes `CHECK` (solde jamais négatif, montant minimum de 1 €) ;
- la mise à jour automatique de `users.updated_at` par MySQL.

**Base déjà créée** avant l'ajout de la suspension : exécuter une fois, depuis `back/`, puis régénérer le client Prisma.

```bash
npx prisma db execute --file ../prisma/suspension.sql
npm run db:generate
```

### Schéma

```
users (1) ──────< (N) comptes_bancaires (1) ──────< (N) transactions
                                         │               (compte émetteur)
                                         └──────────< (N) transactions
                                                         (compte destinataire)
```

| Table | Rôle |
|---|---|
| `users` | Clients et administrateurs (`admin = true`) |
| `comptes_bancaires` | Comptes courant, Livret A, PEL, avec IBAN unique, solde et statut |
| `transactions` | Dépôts, retraits et virements |
| `sessions` | Sessions utilisateur (gérée par express-mysql-session) |

| Type | Compte émetteur | Compte destinataire |
|---|---|---|
| `depot` | `NULL` | compte crédité |
| `retrait` | compte débité | `NULL` |
| `virement` | compte débité | compte crédité |

Pour un compte donné, un virement s'affiche comme **émis** s'il en est l'émetteur et comme **reçu** s'il en est le destinataire (champ `sens` renvoyé par l'API : `credit`, `debit` ou `interne`). **Rien n'est jamais effacé** : un compte à 0 € passe au statut `ferme` et disparaît de l'espace client, un client passe en `suspended_at` (réversible). Comptes et transactions restent en base.

Collection MongoDB `journal` : `{ at, type, user_id, email, admin, ip, details }`, index sur `at` et `type`.

---

## Lancement

```bash
cd back
npm run dev
```

- Application : [http://localhost:3000](http://localhost:3000)
- Page de démonstration : [http://localhost:3000/demo.html](http://localhost:3000/demo.html)
- Documentation de l'API (Swagger, en dev) : [http://localhost:3000/swagger](http://localhost:3000/swagger)

En production : `npm run build` puis `npm run prod`. Avec `K_BACK_NODE_ENV=prod`, le cookie de session est `secure` (HTTPS obligatoire) et la page demande au navigateur de charger ses ressources en HTTPS.

---

## Comptes de test

| Rôle | Email | Mot de passe | Particularité |
|---|---|---|---|
| Admin | admin@kampusbank.fr | Admin1234 | Accès à l'espace administrateur |
| Client | sophie.martin@mail.fr | Password123 | Compte courant + Livret A |
| Client | lucas.bernard@mail.fr | Password123 | PEL à 0 € (test de fermeture) |
| Client | emma.petit@mail.fr | Password123 | Compte bloqué (test des opérations refusées) |

Une seule page de connexion suffit (`connexion.html`) : après `POST /api/auth/login`, le front redirige vers l'espace client ou administrateur selon le rôle renvoyé. `admin-connexion.html` est une entrée dédiée qui refuse les comptes non admin.

---

## Architecture du back-end

```
requête -> route (validation zod, middlewares auth / admin)
        -> controller  : lit la requête, appelle le service, renvoie la réponse HTTP
        -> service     : règles de gestion, lève une HttpError (code + message)
        -> model       : accès aux données (Prisma / MySQL, MongoDB)
```

| Service | Responsabilité |
|---|---|
| `auth.service` | Inscription (hachage bcrypt), connexion, profil |
| `compte.service` | Liste, détail, ouverture (IBAN auto), fermeture si solde = 0 |
| `operation.service` | Dépôt, retrait, virements interne et par IBAN |
| `transaction.service` | Historique du client ou d'un compte |
| `dashboard.service` | Informations personnelles, comptes, solde total |
| `client.service` | Admin : clients, recherche, modification, suspension en deux temps, réactivation |
| `adminCompte.service` | Admin : comptes, blocage, historique d'un compte |
| `stats.service` | Admin : statistiques globales |
| `journal.service` | Journal d'activité MongoDB (n'interrompt jamais une requête) |
| `iban.service` | Génération des IBAN `FR76-YBNK-XXXX-XXXX-XXXX-XXXX-XXX` |

Les erreurs métier (`HttpError`) sont transformées en réponse JSON `{ message, errors? }` par `error.middleware.ts`.

### Routes de l'API

| Méthode | Route | Accès |
|---|---|---|
| GET | `/api/csrf-token` | public |
| POST | `/api/auth/register`, `/api/auth/login` | public (login limité) |
| POST | `/api/auth/logout` | connecté |
| GET / PATCH | `/api/auth/me` | connecté |
| GET | `/api/dashboard` | connecté |
| GET / POST | `/api/comptes` | connecté |
| GET / DELETE | `/api/comptes/:id` | connecté (ses comptes) |
| GET | `/api/comptes/:id/transactions`, `/api/transactions` | connecté |
| POST | `/api/operations/depot`, `/retrait`, `/virement` | connecté |
| GET | `/api/admin/clients`, `/api/admin/clients/:id` | admin |
| PATCH | `/api/admin/clients/:id` | admin |
| POST | `/api/admin/clients/:id/suspendre`, `/reactiver` | admin |
| GET | `/api/admin/comptes`, `/api/admin/comptes/:id/transactions` | admin |
| PATCH | `/api/admin/comptes/:id/statut` | admin |
| GET | `/api/admin/stats`, `/api/admin/journal` | admin |

Toutes les requêtes `POST`, `PATCH` et `DELETE` doivent envoyer le jeton CSRF dans l'en-tête `x-csrf-token`.

---

## Fonctionnalités

### Espace client
- Inscription, connexion, déconnexion
- Tableau de bord : informations personnelles, comptes, solde total, dernières opérations
- Modification du profil
- Comptes : liste, détail (solde, type, IBAN, date de création), ouverture, fermeture si solde = 0
- Opérations : dépôt, retrait, virement entre ses comptes, virement vers un autre client par IBAN
- Historique des transactions (filtres entrées / sorties)

### Espace administrateur
- Statistiques : nombre de clients, nombre de comptes, somme totale des dépôts
- Clients : liste, recherche par nom, email ou IBAN, fiche avec comptes, modification, suspension avec confirmation (taper « SUSPENDRE ») et réactivation : aucune donnée n'est effacée
- Comptes : liste avec recherche et filtre, blocage et déblocage, historique d'un compte
- Journal d'activité (MongoDB)

---

## Règles de gestion

### Authentification
| Règle | Implémentation |
|---|---|
| Mots de passe hashés | `bcrypt` à l'inscription (`auth.service`) |
| Routes réservées | Middlewares `isAuthenticated` et `isAdmin` |
| Pages réservées | `requireUser()` dans `maquette/assets/js/api.js` redirige vers la connexion |
| Protection CSRF | `csrf-sync` : jeton récupéré via `GET /api/csrf-token`, envoyé dans l'en-tête `x-csrf-token` |
| Rate limiting | `express-rate-limit` : 10 essais par IP toutes les 15 minutes sur `POST /api/auth/login` |
| Fixation de session | Nouvel identifiant de session à chaque connexion |

### Comptes bancaires
- IBAN généré automatiquement au format `FR76-YBNK-XXXX-XXXX-XXXX-XXXX-XXX`
- Plusieurs comptes par client
- Fermeture uniquement si le solde vaut exactement 0 € (le compte et son historique sont conservés)
- Aucune opération possible sur un compte bloqué (ni en émission, ni en réception)

### Opérations
| Opération | Règles |
|---|---|
| Dépôt | Minimum 1 € |
| Retrait | Minimum 1 €, maximum 1 000 €, solde jamais négatif |
| Virement | Minimum 1 €, solde source suffisant, vers ses comptes ou vers un autre client |

Chaque opération s'exécute dans une transaction Prisma : le solde est modifié par un `UPDATE` conditionnel (compte actif, solde suffisant) qui vérifie et écrit en une seule requête. Deux retraits simultanés ne peuvent pas rendre un solde négatif, et un virement ne peut jamais débiter sans créditer. Les règles sont aussi vérifiées côté front pour guider l'utilisateur.

### Validation des données (zod)
| Champ | Règle |
|---|---|
| Email | Format valide et unique |
| Téléphone | 10 chiffres |
| Mot de passe | 8 caractères minimum, 1 majuscule, 1 chiffre |
| Montants | Positifs, 2 décimales maximum (« 12,50 » ou « 12.5 » acceptés) |

---

## Structure du projet

```
Kampusbank/
├── back/                        # API Express
│   ├── prisma/
│   │   ├── schema.prisma        # schéma de la base (client généré dans src/generated/)
│   │   ├── migrations/          # migrations Prisma (init, suspension)
│   │   └── seed.ts              # données de test (seed Prisma)
│   ├── src/
│   │   ├── config/              # env, prisma (MySQL), mongo, session
│   │   ├── middlewares/         # auth, admin, csrf, rate limit, validation, erreurs
│   │   ├── routes/              # /api/auth, /dashboard, /comptes, /transactions, /operations, /admin
│   │   ├── controllers/         # HTTP uniquement
│   │   ├── services/            # règles de gestion
│   │   ├── models/              # accès aux données
│   │   ├── validators/          # schémas zod
│   │   ├── utils/               # HttpError, sessions
│   │   ├── app.ts               # Express : helmet, statique, /api
│   │   └── server.ts
│   ├── prisma.config.ts
│   ├── .env.example
│   └── package.json
├── maquette/                    # interface HTML / CSS / JS servie par Express
│   ├── index.html               # page d'accueil publique
│   ├── connexion.html           # connexion
│   ├── inscription.html, accueil.html, compte.html, virement.html, profil.html
│   ├── admin-connexion.html, admin.html, admin-client.html, admin-modifier.html,
│   │   admin-comptes.html, admin-historique.html, admin-journal.html
│   ├── demo.html                # parcours de démonstration
│   └── assets/
│       ├── style.css            # design (contraste AAA)
│       ├── logo.svg
│       └── js/                  # api.js (fetch + CSRF), ui.js, pages/*.js
├── prisma/
│   ├── extra.sql                # CHECK + ON UPDATE (Prisma ne sait pas les générer)
│   ├── suspension.sql           # mise à jour d'une base créée avant la suspension
│   └── seed.sql                 # données de test en SQL pur
├── uml/                         # MCD, MLD, cas d'utilisation, classes (.puml + .png)
├── database.sql                 # script de création des tables (autonome)
├── docker-compose.yml           # MongoDB
└── README.md
```

---

## Diagrammes UML

| Diagramme | Source PlantUML | Export PNG |
|---|---|---|
| MCD (modèle conceptuel de données) | [`uml/01_mcd.puml`](uml/01_mcd.puml) | [`uml/KampusBank_MCD.png`](uml/KampusBank_MCD.png) |
| MLD (modèle logique de données) | [`uml/02_mld.puml`](uml/02_mld.puml) | [`uml/KampusBank_MLD.png`](uml/KampusBank_MLD.png) |
| Cas d'utilisation | [`uml/03_cas_utilisation.puml`](uml/03_cas_utilisation.puml) | [`uml/KampusBank_CasUtilisation.png`](uml/KampusBank_CasUtilisation.png) |
| Diagramme de classes | [`uml/04_diagramme_classes.puml`](uml/04_diagramme_classes.puml) | [`uml/KampusBank_Classes.png`](uml/KampusBank_Classes.png) |

---

## Livrables

| Livrable | Emplacement |
|---|---|
| Application web complète | `back/` (API) + `maquette/` (interface) |
| Script SQL de création des tables | `database.sql` (autonome, sans Prisma) |
| Script SQL de données de test | `prisma/seed.sql` (équivalent Prisma : `back/prisma/seed.ts`) |
| Export de la base | `mysqldump -u root -p kampusbank > kampusbank.sql` |
| Diagrammes MCD / MLD | `uml/` |
