-- =====================================================
-- KampusBank - Données de test
-- Exécution : npm run db:seed  (prisma db execute --file prisma/seed.sql)
-- Réexécutable : le script vide les tables puis réinsère
-- les mêmes données avec des identifiants fixes.
--
-- Contenu :
--   - 1 admin + 9 clients (recherche par nom / email / IBAN)
--   - 16 comptes : courant, livret_a, pel ; 1 compte bloqué (Emma),
--     1 PEL à 0 € avec historique (Lucas, test de suppression)
--   - 39 transactions sur ~3 mois (dépôts, retraits, virements entre
--     ses comptes et vers d'autres clients) pour l'historique et les
--     statistiques admin ; chaque solde = cumul exact des opérations
--
-- Mots de passe (hashés avec bcrypt, 10 rounds) :
--   admin@kampusbank.fr -> Admin1234
--   tous les clients    -> Password123
-- =====================================================

-- Purge dans l'ordre des clés étrangères
DELETE FROM transactions;
DELETE FROM comptes_bancaires;
DELETE FROM users;

-- ---------------- users ----------------

INSERT INTO users (id, lastname, firstname, email, phone, address, postal_code, city, birth_date, password, admin, created_at) VALUES
(1,  'Moreau',   'Claire', 'admin@kampusbank.fr',    '0600000001', '1 rue de la Banque',         '75001', 'Paris',           '1985-04-12', '$2b$10$WJ07ZVCZFyc0yujLuL0YXOm/iNjvux/GUQGnswDFIiLxRa/ia7Yom', TRUE,  DATE_SUB(NOW(), INTERVAL 120 DAY)),
(2,  'Martin',   'Sophie', 'sophie.martin@mail.fr',  '0612345678', '12 avenue de la République', '69001', 'Lyon',            '1998-06-15', '$2b$10$tiKQrUPNNa46t.v/eLHv/u5VAiWSFQzq6POjq3hNVJKeEAOtvDE5S', FALSE, DATE_SUB(NOW(), INTERVAL 92 DAY)),
(3,  'Bernard',  'Lucas',  'lucas.bernard@mail.fr',  '0623456789', '8 rue des Lilas',            '33000', 'Bordeaux',        '2000-11-03', '$2b$10$tiKQrUPNNa46t.v/eLHv/u5VAiWSFQzq6POjq3hNVJKeEAOtvDE5S', FALSE, DATE_SUB(NOW(), INTERVAL 77 DAY)),
(4,  'Petit',    'Emma',   'emma.petit@mail.fr',     '0634567890', '25 boulevard Voltaire',      '75011', 'Paris',           '1999-02-27', '$2b$10$tiKQrUPNNa46t.v/eLHv/u5VAiWSFQzq6POjq3hNVJKeEAOtvDE5S', FALSE, DATE_SUB(NOW(), INTERVAL 82 DAY)),
(5,  'Roux',     'Thomas', 'thomas.roux@mail.fr',    '0645678901', '3 place Bellecour',          '69002', 'Lyon',            '1995-09-21', '$2b$10$tiKQrUPNNa46t.v/eLHv/u5VAiWSFQzq6POjq3hNVJKeEAOtvDE5S', FALSE, DATE_SUB(NOW(), INTERVAL 90 DAY)),
(6,  'Garnier',  'Léa',    'lea.garnier@mail.fr',    '0656789012', '14 rue Nationale',           '59000', 'Lille',           '1997-01-30', '$2b$10$tiKQrUPNNa46t.v/eLHv/u5VAiWSFQzq6POjq3hNVJKeEAOtvDE5S', FALSE, DATE_SUB(NOW(), INTERVAL 85 DAY)),
(7,  'Lefevre',  'Hugo',   'hugo.lefevre@mail.fr',   '0667890123', '22 cours Mirabeau',          '13100', 'Aix-en-Provence', '2001-05-08', '$2b$10$tiKQrUPNNa46t.v/eLHv/u5VAiWSFQzq6POjq3hNVJKeEAOtvDE5S', FALSE, DATE_SUB(NOW(), INTERVAL 67 DAY)),
(8,  'Dubois',   'Chloé',  'chloe.dubois@mail.fr',   '0678901234', '5 rue de la Paix',           '75002', 'Paris',           '1993-12-14', '$2b$10$tiKQrUPNNa46t.v/eLHv/u5VAiWSFQzq6POjq3hNVJKeEAOtvDE5S', FALSE, DATE_SUB(NOW(), INTERVAL 91 DAY)),
(9,  'Fontaine', 'Nathan', 'nathan.fontaine@mail.fr','0689012345', '18 rue Sainte-Catherine',    '33000', 'Bordeaux',        '1996-03-19', '$2b$10$tiKQrUPNNa46t.v/eLHv/u5VAiWSFQzq6POjq3hNVJKeEAOtvDE5S', FALSE, DATE_SUB(NOW(), INTERVAL 79 DAY)),
(10, 'Girard',   'Manon',  'manon.girard@mail.fr',   '0690123456', '9 quai des Chartrons',       '33300', 'Bordeaux',        '2002-08-25', '$2b$10$tiKQrUPNNa46t.v/eLHv/u5VAiWSFQzq6POjq3hNVJKeEAOtvDE5S', FALSE, DATE_SUB(NOW(), INTERVAL 86 DAY));

-- ---------------- comptes_bancaires ----------------
-- Sophie : courant + Livret A          | Lucas : PEL à 0 € (suppression) + courant
-- Emma   : courant bloqué              | Chloé : 3 comptes (courant, Livret A, PEL)
-- Le solde de chaque compte correspond au cumul de ses transactions.

INSERT INTO comptes_bancaires (id, reference_utilisateur, iban, type, balance, statut, created_at) VALUES
(1,  2,  'FR76-YBNK-0002-0001-0000-0000-001', 'courant',  2200.00, 'actif',  DATE_SUB(NOW(), INTERVAL 91 DAY)),
(2,  2,  'FR76-YBNK-0002-0002-0000-0000-002', 'livret_a', 3400.00, 'actif',  DATE_SUB(NOW(), INTERVAL 86 DAY)),
(3,  3,  'FR76-YBNK-0003-0001-0000-0000-003', 'pel',         0.00, 'actif',  DATE_SUB(NOW(), INTERVAL 71 DAY)),
(4,  3,  'FR76-YBNK-0003-0002-0000-0000-004', 'courant',  1425.00, 'actif',  DATE_SUB(NOW(), INTERVAL 76 DAY)),
(5,  4,  'FR76-YBNK-0004-0001-0000-0000-005', 'courant',   750.00, 'bloque', DATE_SUB(NOW(), INTERVAL 81 DAY)),
(6,  5,  'FR76-YBNK-0005-0001-0000-0000-006', 'courant',  1175.00, 'actif',  DATE_SUB(NOW(), INTERVAL 89 DAY)),
(7,  5,  'FR76-YBNK-0005-0002-0000-0000-007', 'livret_a', 1300.00, 'actif',  DATE_SUB(NOW(), INTERVAL 89 DAY)),
(8,  6,  'FR76-YBNK-0006-0001-0000-0000-008', 'courant',  1390.00, 'actif',  DATE_SUB(NOW(), INTERVAL 83 DAY)),
(9,  6,  'FR76-YBNK-0006-0002-0000-0000-009', 'pel',      2400.00, 'actif',  DATE_SUB(NOW(), INTERVAL 83 DAY)),
(10, 7,  'FR76-YBNK-0007-0001-0000-0000-010', 'courant',   550.00, 'actif',  DATE_SUB(NOW(), INTERVAL 66 DAY)),
(11, 8,  'FR76-YBNK-0008-0001-0000-0000-011', 'courant',  2510.00, 'actif',  DATE_SUB(NOW(), INTERVAL 90 DAY)),
(12, 8,  'FR76-YBNK-0008-0002-0000-0000-012', 'livret_a', 1300.00, 'actif',  DATE_SUB(NOW(), INTERVAL 87 DAY)),
(13, 8,  'FR76-YBNK-0008-0003-0000-0000-013', 'pel',      1000.00, 'actif',  DATE_SUB(NOW(), INTERVAL 60 DAY)),
(14, 9,  'FR76-YBNK-0009-0001-0000-0000-014', 'courant',   290.00, 'actif',  DATE_SUB(NOW(), INTERVAL 78 DAY)),
(15, 10, 'FR76-YBNK-0010-0001-0000-0000-015', 'courant',  1310.00, 'actif',  DATE_SUB(NOW(), INTERVAL 85 DAY)),
(16, 10, 'FR76-YBNK-0010-0002-0000-0000-016', 'livret_a',  950.00, 'actif',  DATE_SUB(NOW(), INTERVAL 85 DAY));

-- ---------------- transactions ----------------
-- Conventions : depot (sender NULL), retrait (receiver NULL), virement (les deux).
-- Montants >= 1 €, retraits <= 1 000 €,
-- aucun solde ne passe en négatif à aucun moment.

INSERT INTO transactions (id, comptes_bancaires_sender, comptes_bancaires_receiver, type, amount, label, created_at) VALUES
(1,  NULL, 1,    'depot',    2500.00, 'Dépôt initial',            DATE_SUB(NOW(), INTERVAL 90 DAY)),
(2,  NULL, 11,   'depot',    3200.00, 'Dépôt initial',            DATE_SUB(NOW(), INTERVAL 89 DAY)),
(3,  NULL, 6,    'depot',    1800.00, 'Dépôt initial',            DATE_SUB(NOW(), INTERVAL 88 DAY)),
(4,  NULL, 7,    'depot',    1000.00, 'Épargne initiale',         DATE_SUB(NOW(), INTERVAL 88 DAY)),
(5,  NULL, 12,   'depot',     800.00, 'Épargne initiale',         DATE_SUB(NOW(), INTERVAL 86 DAY)),
(6,  NULL, 2,    'depot',    3000.00, 'Épargne initiale',         DATE_SUB(NOW(), INTERVAL 85 DAY)),
(7,  NULL, 15,   'depot',    1600.00, 'Dépôt initial',            DATE_SUB(NOW(), INTERVAL 84 DAY)),
(8,  NULL, 16,   'depot',     700.00, 'Épargne initiale',         DATE_SUB(NOW(), INTERVAL 84 DAY)),
(9,  NULL, 8,    'depot',    2100.00, 'Dépôt initial',            DATE_SUB(NOW(), INTERVAL 82 DAY)),
(10, NULL, 9,    'depot',    2000.00, 'Ouverture du PEL',         DATE_SUB(NOW(), INTERVAL 82 DAY)),
(11, NULL, 5,    'depot',     650.00, 'Dépôt initial',            DATE_SUB(NOW(), INTERVAL 80 DAY)),
(12, NULL, 14,   'depot',    1100.00, 'Dépôt initial',            DATE_SUB(NOW(), INTERVAL 77 DAY)),
(13, NULL, 4,    'depot',    1200.00, 'Dépôt initial',            DATE_SUB(NOW(), INTERVAL 75 DAY)),
(14, NULL, 3,    'depot',     500.00, 'Versement sur le PEL',     DATE_SUB(NOW(), INTERVAL 70 DAY)),
(15, 11,   12,   'virement',  500.00, 'Épargne',                  DATE_SUB(NOW(), INTERVAL 70 DAY)),
(16, NULL, 10,   'depot',     900.00, 'Dépôt initial',            DATE_SUB(NOW(), INTERVAL 65 DAY)),
(17, 1,    NULL, 'retrait',   300.00, 'Retrait DAB',              DATE_SUB(NOW(), INTERVAL 60 DAY)),
(18, 11,   13,   'virement', 1000.00, 'Versement sur le PEL',     DATE_SUB(NOW(), INTERVAL 58 DAY)),
(19, 8,    9,    'virement',  400.00, 'Versement sur le PEL',     DATE_SUB(NOW(), INTERVAL 55 DAY)),
(20, 15,   16,   'virement',  250.00, 'Épargne mensuelle',        DATE_SUB(NOW(), INTERVAL 52 DAY)),
(21, 6,    7,    'virement',  300.00, 'Épargne',                  DATE_SUB(NOW(), INTERVAL 50 DAY)),
(22, 1,    2,    'virement',  200.00, 'Épargne mensuelle',        DATE_SUB(NOW(), INTERVAL 45 DAY)),
(23, 14,   NULL, 'retrait',   900.00, 'Retrait DAB',              DATE_SUB(NOW(), INTERVAL 44 DAY)),
(24, 4,    NULL, 'retrait',   200.00, 'Retrait DAB',              DATE_SUB(NOW(), INTERVAL 40 DAY)),
(25, 6,    NULL, 'retrait',   400.00, 'Retrait DAB',              DATE_SUB(NOW(), INTERVAL 35 DAY)),
(26, 11,   NULL, 'retrait',   600.00, 'Retrait DAB',              DATE_SUB(NOW(), INTERVAL 33 DAY)),
(27, 1,    10,   'virement',  150.00, 'Remboursement week-end',   DATE_SUB(NOW(), INTERVAL 30 DAY)),
(28, 8,    NULL, 'retrait',   250.00, 'Retrait DAB',              DATE_SUB(NOW(), INTERVAL 28 DAY)),
(29, 3,    4,    'virement',  500.00, 'Clôture du PEL',           DATE_SUB(NOW(), INTERVAL 25 DAY)),
(30, NULL, 11,   'depot',    1500.00, 'Virement de salaire',      DATE_SUB(NOW(), INTERVAL 21 DAY)),
(31, NULL, 1,    'depot',     800.00, 'Virement de salaire',      DATE_SUB(NOW(), INTERVAL 20 DAY)),
(32, 10,   NULL, 'retrait',   500.00, 'Retrait DAB',              DATE_SUB(NOW(), INTERVAL 18 DAY)),
(33, 1,    2,    'virement',  200.00, 'Épargne mensuelle',        DATE_SUB(NOW(), INTERVAL 15 DAY)),
(34, 8,    15,   'virement',   60.00, 'Remboursement concert',    DATE_SUB(NOW(), INTERVAL 14 DAY)),
(35, 1,    5,    'virement',  100.00, 'Remboursement restaurant', DATE_SUB(NOW(), INTERVAL 78 DAY)),
(36, 4,    6,    'virement',   75.00, 'Part du cadeau commun',    DATE_SUB(NOW(), INTERVAL 10 DAY)),
(37, 11,   14,   'virement',   90.00, 'Remboursement courses',    DATE_SUB(NOW(), INTERVAL 7 DAY)),
(38, 1,    NULL, 'retrait',   150.00, 'Retrait DAB',              DATE_SUB(NOW(), INTERVAL 5 DAY)),
(39, 15,   NULL, 'retrait',   100.00, 'Retrait DAB',              DATE_SUB(NOW(), INTERVAL 3 DAY));
