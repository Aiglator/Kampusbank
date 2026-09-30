# KampusBank

Application web bancaire pour la banque fictive **KampusBank** : les clients gèrent leurs comptes et opérations en ligne, les administrateurs supervisent l'ensemble du système.

Projet TypeScript : Node.js / Express (API, dossier `back/`) + React (dossier `front/`) — EEMI.

---

## Stack technique

| Couche | Technologies |
|---|---|
| Langage | TypeScript (front et back) |
| Back-end | Node.js, Express 5 (API REST JSON), tsx (exécution en dev) |
| Base de données | MySQL 8, Prisma (schéma et migrations), mysql2/promise (requêtes) |
| Front-end | React 19, Vite, React Router |
| UI | Bootstrap 5, Font Awesome, Chart.js (react-chartjs-2), GSAP |
| Sécurité | bcrypt, express-session, csrf-sync, express-rate-limit, helmet, zod |

**Répartition Prisma / mysql2**
- **Prisma** définit le schéma (`back/prisma/schema.prisma`), crée la base et versionne les migrations.
- **mysql2/promise** exécute toutes les requêtes de l'application, en requêtes préparées.

**Répartition Express / React**
- **`back/`** : Express expose une API JSON sous `/api` et gère la session, l'authentification et les règles métier.
- **`front/`** : React (lancé avec Vite) affiche toutes les pages et appelle l'API avec `fetch`.
- Chaque dossier a son propre `package.json` et ses propres dépendances.
- En développement, Vite redirige `/api` vers Express (proxy) : front et API partagent la même origine, pas besoin de CORS.
- En production, `npm run build` dans `front/` génère `front/dist/`, servi en statique par Express.

---

## Prérequis

- Node.js **20.19** ou plus récent
- MySQL **8.0.16** ou plus récent (nécessaire pour les contraintes `CHECK`)

---

## Installation

```bash
git clone https://github.com/Aiglator/Kampusbank.git
cd Kampusbank
```

### Back-end (dossier `back/`)

```bash
mkdir back
cd back

# Initialiser le projet Node
npm init -y
npm pkg set type=module

# Dépendances
npm install express mysql2 express-session express-mysql-session bcrypt csrf-sync express-rate-limit zod helmet dotenv morgan

# Dépendances de développement
npm install -D typescript tsx prisma @types/node @types/express @types/express-session @types/express-mysql-session @types/bcrypt @types/morgan

# Configuration TypeScript (génère tsconfig.json)
npx tsc --init

# Variables d'environnement
cp .env.example .env
cd ..
```

Renseigner ensuite les identifiants MySQL dans `back/.env`.

Dans `back/tsconfig.json`, indiquer au minimum :

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "rootDir": "src",
    "outDir": "dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

Scripts à ajouter dans `back/package.json` :

```json
{
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "db:migrate": "prisma migrate dev",
    "db:deploy": "prisma migrate deploy",
    "db:seed": "prisma db execute --file prisma/seed.sql",
    "db:reset": "prisma migrate reset --force && npm run db:seed",
    "db:studio": "prisma studio"
  }
}
```

### Front-end (dossier `front/`)

```bash
# Créer le projet React avec Vite
npm create vite@latest front -- --template react-ts

# Installer les dépendances
cd front
npm install
npm install react-router-dom bootstrap @fortawesome/fontawesome-free chart.js react-chartjs-2 gsap
cd ..
```

Proxy de développement dans `front/vite.config.ts` :

```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { "/api": "http://localhost:3000" },
  },
});
```

---

## Base de données

### Première création

Toutes les commandes Prisma se lancent depuis `back/`.

```bash
cd back

# 1. Générer la migration initiale sans l'appliquer
npx prisma migrate dev --name init --create-only

# 2. Coller le contenu de prisma/extra.sql à la fin de
#    prisma/migrations/<date>_init/migration.sql

# 3. Créer la base, les tables et les contraintes
npm run db:migrate

# 4. Insérer les données de test (seed Prisma : back/prisma/seed.ts)
npm run db:seed
```

Le seed est réexécutable : il vide les tables puis réinsère 10 utilisateurs (1 admin, 9 clients), 16 comptes (courant, Livret A, PEL, dont 1 bloqué et 1 PEL à 0 €) et 39 transactions sur environ 3 mois. Chaque solde correspond exactement au cumul des transactions du compte. Le même jeu de données existe en SQL pur dans `prisma/seed.sql` (livrable).

`prisma/extra.sql` ajoute ce que Prisma ne sait pas générer :
- les contraintes `CHECK` (solde jamais négatif, montant minimum de 1 €) ;
- la mise à jour automatique de `users.updated_at` par MySQL.

### Modifier le schéma

```bash
npx prisma migrate dev --name description_du_changement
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

Conventions pour les transactions :

| Type | Compte émetteur | Compte destinataire |
|---|---|---|
| `depot` | `NULL` | compte crédité |
| `retrait` | compte débité | `NULL` |
| `virement` | compte débité | compte crédité |

Pour un compte donné, un virement s'affiche comme **émis** s'il en est l'émetteur et comme **reçu** s'il en est le destinataire.

La suppression d'un compte (solde à 0) conserve l'historique : la référence au compte supprimé passe à `NULL` dans les transactions.

---

## Diagrammes UML

Tous les diagrammes se trouvent dans le dossier [`uml/`](uml/) : les sources PlantUML (`.puml`) et leurs exports PNG.

| Diagramme | Source PlantUML | Export PNG |
|---|---|---|
| MCD (modèle conceptuel de données) | [`uml/01_mcd.puml`](uml/01_mcd.puml) | [`uml/KampusBank_MCD.png`](uml/KampusBank_MCD.png) |
| MLD (modèle logique de données) | [`uml/02_mld.puml`](uml/02_mld.puml) | [`uml/KampusBank_MLD.png`](uml/KampusBank_MLD.png) |
| Cas d'utilisation | [`uml/03_cas_utilisation.puml`](uml/03_cas_utilisation.puml) | [`uml/KampusBank_CasUtilisation.png`](uml/KampusBank_CasUtilisation.png) |
| Diagramme de classes | [`uml/04_diagramme_classes.puml`](uml/04_diagramme_classes.puml) | [`uml/KampusBank_Classes.png`](uml/KampusBank_Classes.png) |

---

## Comptes de test

| Rôle | Email | Mot de passe | Particularité |
|---|---|---|---|
| Admin | admin@kampusbank.fr | Admin1234 | Accès à l'espace administrateur |
| Client | sophie.martin@mail.fr | Password123 | Compte courant + Livret A |
| Client | lucas.bernard@mail.fr | Password123 | PEL à 0 € (test de suppression) |
| Client | emma.petit@mail.fr | Password123 | Compte bloqué (test des opérations refusées) |

---

## Lancement

Dans deux terminaux :

```bash
# Terminal 1 : API
cd back
npm run dev
```

```bash
# Terminal 2 : front
cd front
npm run dev
```

- Front React : [http://localhost:5173](http://localhost:5173)
- API Express : [http://localhost:3000/api](http://localhost:3000/api)

En production :

```bash
cd front && npm run build
cd ../back && npm run build && npm start
```

L'application complète (front + API) est alors servie sur [http://localhost:3000](http://localhost:3000).

---

## Fonctionnalités

### Espace client
- Inscription, connexion, déconnexion
- Tableau de bord : informations personnelles et comptes
- Modification du profil
- Comptes : liste, détail (solde, type, IBAN, date de création), création, suppression si solde = 0
- Opérations : dépôt, retrait, virement entre ses comptes, virement vers un autre client par IBAN
- Historique des transactions

### Espace administrateur
- Clients : liste, détail avec comptes, modification, suppression avec confirmation
- Recherche d'un client par nom, email ou IBAN
- Comptes : liste, comptes d'un client, blocage et déblocage, historique
- Statistiques (graphiques Chart.js) : nombre de clients, nombre de comptes, somme totale des dépôts

Une seule page de connexion : après `POST /api/auth/login`, React redirige vers l'espace client ou administrateur selon le rôle renvoyé par l'API.

---

## Règles de gestion

### Authentification
| Règle | Implémentation |
|---|---|
| Mots de passe hashés | `bcrypt` à l'inscription et à la modification |
| Routes API réservées | Middlewares `isAuthenticated` et `isAdmin` |
| Pages réservées (React) | Composants `ProtectedRoute` et `AdminRoute` (React Router) |
| Protection CSRF | `csrf-sync` : jeton récupéré via `GET /api/csrf-token`, envoyé dans l'en-tête `x-csrf-token` |
| Rate limiting | `express-rate-limit` sur `POST /login` |

### Comptes bancaires
- IBAN généré automatiquement au format `FR76-YBNK-XXXX-XXXX-XXXX-XXXX-XXX`
- Plusieurs comptes par client
- Suppression uniquement si le solde vaut exactement 0 €
- Aucune opération possible sur un compte bloqué

### Opérations
| Opération | Règles |
|---|---|
| Dépôt | Minimum 1 € |
| Retrait | Minimum 1 €, maximum 1 000 €, solde jamais négatif |
| Virement | Minimum 1 €, solde source suffisant, vers ses comptes ou vers un autre client |

Chaque opération s'exécute dans une transaction SQL (`BEGIN` / `COMMIT` / `ROLLBACK`) avec verrouillage des lignes (`SELECT ... FOR UPDATE`) : un virement ne peut jamais débiter sans créditer.

### Validation des données (zod)
| Champ | Règle |
|---|---|
| Email | Format valide et unique |
| Téléphone | 10 chiffres |
| Mot de passe | 8 caractères minimum, 1 majuscule, 1 chiffre |
| Montants | Positifs, 2 décimales maximum |

---

## Structure du projet

```
Kampusbank/
├── back/                        # API Express
│   ├── prisma/
│   │   ├── schema.prisma        # schéma de la base
│   │   ├── extra.sql            # CHECK + ON UPDATE à ajouter à la migration initiale
│   │   ├── seed.sql             # données de test
│   │   └── migrations/          # générées par Prisma
│   ├── src/
│   │   ├── config/db.ts         # pool mysql2
│   │   ├── middlewares/         # auth, admin, csrf, rate limit, erreurs
│   │   ├── routes/              # /api/auth, /api/comptes, /api/operations, /api/admin
│   │   ├── controllers/
│   │   ├── services/            # logique métier (IBAN, opérations)
│   │   ├── validators/          # schémas zod
│   │   ├── app.ts
│   │   └── server.ts
│   ├── dist/                    # JS compilé (npm run build)
│   ├── prisma.config.ts
│   ├── tsconfig.json
│   ├── .env.example
│   └── package.json
├── front/                       # front React (Vite)
│   ├── src/
│   │   ├── api/                 # appels fetch vers /api
│   │   ├── components/          # composants réutilisables, ProtectedRoute, AdminRoute
│   │   ├── pages/               # pages client et admin
│   │   ├── App.tsx              # routes React Router
│   │   └── main.tsx
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
├── uml/                         # diagrammes UML (sources .puml + exports .png)
│   ├── 01_mcd.puml
│   ├── 02_mld.puml
│   ├── 03_cas_utilisation.puml
│   ├── 04_diagramme_classes.puml
│   ├── KampusBank_MCD.png
│   ├── KampusBank_MLD.png
│   ├── KampusBank_CasUtilisation.png
│   └── KampusBank_Classes.png
└── README.md
```

---

## Livrables

| Livrable | Emplacement |
|---|---|
| Script SQL de création des tables | `database.sql` (autonome, sans Prisma) ou `prisma/migrations/<date>_init/migration.sql` |
| Script SQL de données de test | `prisma/seed.sql` (équivalent Prisma : `back/prisma/seed.ts`) |
| Export de la base | `mysqldump -u root -p kampusbank > kampusbank.sql` |
| Diagrammes MCD / MLD / cas d'utilisation / classes | `uml/` |