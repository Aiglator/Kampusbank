-- Une banque conserve ses données : plus de suppression définitive.
-- users.suspended_at : date de suspension du client (NULL = actif)
ALTER TABLE `users` ADD COLUMN `suspended_at` TIMESTAMP(0) NULL;

-- statut 'ferme' : compte clôturé à 0 €, conservé avec son historique
ALTER TABLE `comptes_bancaires` MODIFY `statut` ENUM('actif', 'bloque', 'ferme') NOT NULL DEFAULT 'actif';
