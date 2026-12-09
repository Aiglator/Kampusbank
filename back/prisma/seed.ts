// =====================================================
// KampusBank - Seed Prisma (données de test)
// Exécution depuis back/ : npx prisma db seed
// Réexécutable : vide les tables puis réinsère les mêmes données
// avec des identifiants fixes.
//
// Contenu :
//   - 1 admin + 9 clients (recherche par nom / email / IBAN)
//   - 16 comptes : courant, livret_a, pel ; 1 compte bloqué (Emma),
//     1 PEL à 0 € avec historique (Lucas, test de suppression)
//   - 39 transactions sur ~3 mois (dépôts, retraits, virements entre
//     ses comptes et vers d'autres clients) ; chaque solde = cumul exact
//     des opérations, aucun solde négatif à aucun moment
//
// Mots de passe :
//   admin@kampusbank.fr -> Admin1234
//   tous les clients    -> Password123
// =====================================================

import 'dotenv/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../src/generated/prisma/client.ts';

const databaseUrl = process.env.K_BACK_DATABASE_URL;
if (!databaseUrl) throw new Error('K_BACK_DATABASE_URL manquant dans .env');

// Le driver mariadb attend le schéma mariadb:// (compatible MySQL)
const adapter = new PrismaMariaDb(databaseUrl.replace(/^mysql:/, 'mariadb:'));
const prisma = new PrismaClient({ adapter });

// Hashs bcrypt (10 rounds)
const ADMIN_PASSWORD = '$2b$10$WJ07ZVCZFyc0yujLuL0YXOm/iNjvux/GUQGnswDFIiLxRa/ia7Yom'; // Admin1234
const CLIENT_PASSWORD = '$2b$10$tiKQrUPNNa46t.v/eLHv/u5VAiWSFQzq6POjq3hNVJKeEAOtvDE5S'; // Password123

const now = new Date();
const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

const users = [
    { id: 1,  lastname: 'Moreau',   firstname: 'Claire', email: 'admin@kampusbank.fr',     phone: '0600000001', address: '1 rue de la Banque',         postal_code: '75001', city: 'Paris',           birth_date: '1985-04-12', admin: true,  created: 120 },
    { id: 2,  lastname: 'Martin',   firstname: 'Sophie', email: 'sophie.martin@mail.fr',   phone: '0612345678', address: '12 avenue de la République', postal_code: '69001', city: 'Lyon',            birth_date: '1998-06-15', admin: false, created: 92 },
    { id: 3,  lastname: 'Bernard',  firstname: 'Lucas',  email: 'lucas.bernard@mail.fr',   phone: '0623456789', address: '8 rue des Lilas',            postal_code: '33000', city: 'Bordeaux',        birth_date: '2000-11-03', admin: false, created: 77 },
    { id: 4,  lastname: 'Petit',    firstname: 'Emma',   email: 'emma.petit@mail.fr',      phone: '0634567890', address: '25 boulevard Voltaire',      postal_code: '75011', city: 'Paris',           birth_date: '1999-02-27', admin: false, created: 82 },
    { id: 5,  lastname: 'Roux',     firstname: 'Thomas', email: 'thomas.roux@mail.fr',     phone: '0645678901', address: '3 place Bellecour',          postal_code: '69002', city: 'Lyon',            birth_date: '1995-09-21', admin: false, created: 90 },
    { id: 6,  lastname: 'Garnier',  firstname: 'Léa',    email: 'lea.garnier@mail.fr',     phone: '0656789012', address: '14 rue Nationale',           postal_code: '59000', city: 'Lille',           birth_date: '1997-01-30', admin: false, created: 85 },
    { id: 7,  lastname: 'Lefevre',  firstname: 'Hugo',   email: 'hugo.lefevre@mail.fr',    phone: '0667890123', address: '22 cours Mirabeau',          postal_code: '13100', city: 'Aix-en-Provence', birth_date: '2001-05-08', admin: false, created: 67 },
    { id: 8,  lastname: 'Dubois',   firstname: 'Chloé',  email: 'chloe.dubois@mail.fr',    phone: '0678901234', address: '5 rue de la Paix',           postal_code: '75002', city: 'Paris',           birth_date: '1993-12-14', admin: false, created: 91 },
    { id: 9,  lastname: 'Fontaine', firstname: 'Nathan', email: 'nathan.fontaine@mail.fr', phone: '0689012345', address: '18 rue Sainte-Catherine',    postal_code: '33000', city: 'Bordeaux',        birth_date: '1996-03-19', admin: false, created: 79 },
    { id: 10, lastname: 'Girard',   firstname: 'Manon',  email: 'manon.girard@mail.fr',    phone: '0690123456', address: '9 quai des Chartrons',       postal_code: '33300', city: 'Bordeaux',        birth_date: '2002-08-25', admin: false, created: 86 },
];

// Sophie : courant + Livret A          | Lucas : PEL à 0 € (suppression) + courant
// Emma   : courant bloqué              | Chloé : 3 comptes (courant, Livret A, PEL)
const comptes = [
    { id: 1,  user: 2,  iban: 'FR76-YBNK-0002-0001-0000-0000-001', type: 'courant',  balance: '2200.00', statut: 'actif',  created: 91 },
    { id: 2,  user: 2,  iban: 'FR76-YBNK-0002-0002-0000-0000-002', type: 'livret_a', balance: '3400.00', statut: 'actif',  created: 86 },
    { id: 3,  user: 3,  iban: 'FR76-YBNK-0003-0001-0000-0000-003', type: 'pel',      balance: '0.00',    statut: 'actif',  created: 71 },
    { id: 4,  user: 3,  iban: 'FR76-YBNK-0003-0002-0000-0000-004', type: 'courant',  balance: '1425.00', statut: 'actif',  created: 76 },
    { id: 5,  user: 4,  iban: 'FR76-YBNK-0004-0001-0000-0000-005', type: 'courant',  balance: '750.00',  statut: 'bloque', created: 81 },
    { id: 6,  user: 5,  iban: 'FR76-YBNK-0005-0001-0000-0000-006', type: 'courant',  balance: '1175.00', statut: 'actif',  created: 89 },
    { id: 7,  user: 5,  iban: 'FR76-YBNK-0005-0002-0000-0000-007', type: 'livret_a', balance: '1300.00', statut: 'actif',  created: 89 },
    { id: 8,  user: 6,  iban: 'FR76-YBNK-0006-0001-0000-0000-008', type: 'courant',  balance: '1390.00', statut: 'actif',  created: 83 },
    { id: 9,  user: 6,  iban: 'FR76-YBNK-0006-0002-0000-0000-009', type: 'pel',      balance: '2400.00', statut: 'actif',  created: 83 },
    { id: 10, user: 7,  iban: 'FR76-YBNK-0007-0001-0000-0000-010', type: 'courant',  balance: '550.00',  statut: 'actif',  created: 66 },
    { id: 11, user: 8,  iban: 'FR76-YBNK-0008-0001-0000-0000-011', type: 'courant',  balance: '2510.00', statut: 'actif',  created: 90 },
    { id: 12, user: 8,  iban: 'FR76-YBNK-0008-0002-0000-0000-012', type: 'livret_a', balance: '1300.00', statut: 'actif',  created: 87 },
    { id: 13, user: 8,  iban: 'FR76-YBNK-0008-0003-0000-0000-013', type: 'pel',      balance: '1000.00', statut: 'actif',  created: 60 },
    { id: 14, user: 9,  iban: 'FR76-YBNK-0009-0001-0000-0000-014', type: 'courant',  balance: '290.00',  statut: 'actif',  created: 78 },
    { id: 15, user: 10, iban: 'FR76-YBNK-0010-0001-0000-0000-015', type: 'courant',  balance: '1310.00', statut: 'actif',  created: 85 },
    { id: 16, user: 10, iban: 'FR76-YBNK-0010-0002-0000-0000-016', type: 'livret_a', balance: '950.00',  statut: 'actif',  created: 85 },
] as const;

// Conventions : depot (sender null), retrait (receiver null), virement (les deux)
const transactions = [
    { id: 1,  sender: null, receiver: 1,    type: 'depot',    amount: '2500.00', label: 'Dépôt initial',            days: 90 },
    { id: 2,  sender: null, receiver: 11,   type: 'depot',    amount: '3200.00', label: 'Dépôt initial',            days: 89 },
    { id: 3,  sender: null, receiver: 6,    type: 'depot',    amount: '1800.00', label: 'Dépôt initial',            days: 88 },
    { id: 4,  sender: null, receiver: 7,    type: 'depot',    amount: '1000.00', label: 'Épargne initiale',         days: 88 },
    { id: 5,  sender: null, receiver: 12,   type: 'depot',    amount: '800.00',  label: 'Épargne initiale',         days: 86 },
    { id: 6,  sender: null, receiver: 2,    type: 'depot',    amount: '3000.00', label: 'Épargne initiale',         days: 85 },
    { id: 7,  sender: null, receiver: 15,   type: 'depot',    amount: '1600.00', label: 'Dépôt initial',            days: 84 },
    { id: 8,  sender: null, receiver: 16,   type: 'depot',    amount: '700.00',  label: 'Épargne initiale',         days: 84 },
    { id: 9,  sender: null, receiver: 8,    type: 'depot',    amount: '2100.00', label: 'Dépôt initial',            days: 82 },
    { id: 10, sender: null, receiver: 9,    type: 'depot',    amount: '2000.00', label: 'Ouverture du PEL',         days: 82 },
    { id: 11, sender: null, receiver: 5,    type: 'depot',    amount: '650.00',  label: 'Dépôt initial',            days: 80 },
    { id: 12, sender: null, receiver: 14,   type: 'depot',    amount: '1100.00', label: 'Dépôt initial',            days: 77 },
    { id: 13, sender: null, receiver: 4,    type: 'depot',    amount: '1200.00', label: 'Dépôt initial',            days: 75 },
    { id: 14, sender: null, receiver: 3,    type: 'depot',    amount: '500.00',  label: 'Versement sur le PEL',     days: 70 },
    { id: 15, sender: 11,   receiver: 12,   type: 'virement', amount: '500.00',  label: 'Épargne',                  days: 70 },
    { id: 16, sender: null, receiver: 10,   type: 'depot',    amount: '900.00',  label: 'Dépôt initial',            days: 65 },
    { id: 17, sender: 1,    receiver: null, type: 'retrait',  amount: '300.00',  label: 'Retrait DAB',              days: 60 },
    { id: 18, sender: 11,   receiver: 13,   type: 'virement', amount: '1000.00', label: 'Versement sur le PEL',     days: 58 },
    { id: 19, sender: 8,    receiver: 9,    type: 'virement', amount: '400.00',  label: 'Versement sur le PEL',     days: 55 },
    { id: 20, sender: 15,   receiver: 16,   type: 'virement', amount: '250.00',  label: 'Épargne mensuelle',        days: 52 },
    { id: 21, sender: 6,    receiver: 7,    type: 'virement', amount: '300.00',  label: 'Épargne',                  days: 50 },
    { id: 22, sender: 1,    receiver: 2,    type: 'virement', amount: '200.00',  label: 'Épargne mensuelle',        days: 45 },
    { id: 23, sender: 14,   receiver: null, type: 'retrait',  amount: '900.00',  label: 'Retrait DAB',              days: 44 },
    { id: 24, sender: 4,    receiver: null, type: 'retrait',  amount: '200.00',  label: 'Retrait DAB',              days: 40 },
    { id: 25, sender: 6,    receiver: null, type: 'retrait',  amount: '400.00',  label: 'Retrait DAB',              days: 35 },
    { id: 26, sender: 11,   receiver: null, type: 'retrait',  amount: '600.00',  label: 'Retrait DAB',              days: 33 },
    { id: 27, sender: 1,    receiver: 10,   type: 'virement', amount: '150.00',  label: 'Remboursement week-end',   days: 30 },
    { id: 28, sender: 8,    receiver: null, type: 'retrait',  amount: '250.00',  label: 'Retrait DAB',              days: 28 },
    { id: 29, sender: 3,    receiver: 4,    type: 'virement', amount: '500.00',  label: 'Clôture du PEL',           days: 25 },
    { id: 30, sender: null, receiver: 11,   type: 'depot',    amount: '1500.00', label: 'Virement de salaire',      days: 21 },
    { id: 31, sender: null, receiver: 1,    type: 'depot',    amount: '800.00',  label: 'Virement de salaire',      days: 20 },
    { id: 32, sender: 10,   receiver: null, type: 'retrait',  amount: '500.00',  label: 'Retrait DAB',              days: 18 },
    { id: 33, sender: 1,    receiver: 2,    type: 'virement', amount: '200.00',  label: 'Épargne mensuelle',        days: 15 },
    { id: 34, sender: 8,    receiver: 15,   type: 'virement', amount: '60.00',   label: 'Remboursement concert',    days: 14 },
    { id: 35, sender: 1,    receiver: 5,    type: 'virement', amount: '100.00',  label: 'Remboursement restaurant', days: 78 },
    { id: 36, sender: 4,    receiver: 6,    type: 'virement', amount: '75.00',   label: 'Part du cadeau commun',    days: 10 },
    { id: 37, sender: 11,   receiver: 14,   type: 'virement', amount: '90.00',   label: 'Remboursement courses',    days: 7 },
    { id: 38, sender: 1,    receiver: null, type: 'retrait',  amount: '150.00',  label: 'Retrait DAB',              days: 5 },
    { id: 39, sender: 15,   receiver: null, type: 'retrait',  amount: '100.00',  label: 'Retrait DAB',              days: 3 },
] as const;

async function main() {
    await prisma.$transaction([
        // Purge dans l'ordre des clés étrangères
        prisma.transactions.deleteMany(),
        prisma.comptesBancaires.deleteMany(),
        prisma.user.deleteMany(),

        prisma.user.createMany({
            data: users.map(({ created, birth_date, admin, ...u }) => ({
                ...u,
                birth_date: new Date(birth_date),
                password: admin ? ADMIN_PASSWORD : CLIENT_PASSWORD,
                admin,
                created_at: daysAgo(created),
                updated_at: daysAgo(created),
            })),
        }),

        prisma.comptesBancaires.createMany({
            data: comptes.map((c) => ({
                id: c.id,
                reference_utilisateur: c.user,
                iban: c.iban,
                type: c.type,
                balance: c.balance,
                statut: c.statut,
                created_at: daysAgo(c.created),
            })),
        }),

        prisma.transactions.createMany({
            data: transactions.map((t) => ({
                id: t.id,
                comptes_bancaires_sender: t.sender,
                comptes_bancaires_receiver: t.receiver,
                type: t.type,
                amount: t.amount,
                label: t.label,
                created_at: daysAgo(t.days),
            })),
        }),
    ]);

    console.log(`Seed terminé : ${users.length} utilisateurs, ${comptes.length} comptes, ${transactions.length} transactions.`);
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })