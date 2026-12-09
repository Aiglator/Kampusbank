-- Une banque conserve ses données : plus de suppression définitive.
--  - users.suspended_at : date de suspension du client (NULL = actif)
--  - statut 'ferme' : compte clôturé à 0 €, conservé avec son historique
-- À exécuter une fois sur une base existante, depuis back/ :
--   npx prisma db execute --file ../prisma/suspension.sql
-- (déjà inclus dans database.sql pour une nouvelle base)

ALTER TABLE `users`
    ADD COLUMN `suspended_at` TIMESTAMP(0) NULL DEFAULT NULL AFTER `admin`;

ALTER TABLE `comptes_bancaires`
    MODIFY COLUMN `statut` ENUM('actif', 'bloque', 'ferme') NOT NULL DEFAULT 'actif';
