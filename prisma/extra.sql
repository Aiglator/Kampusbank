-- =====================================================
-- KampusBank - Compléments SQL que Prisma ne sait pas générer
-- À coller à la fin de prisma/migrations/<date>_init/migration.sql
-- (voir README, section « Base de données »)
-- =====================================================

-- Règle 4.3 : le solde d'un compte ne peut jamais devenir négatif
ALTER TABLE `comptes_bancaires`
  ADD CONSTRAINT `chk_comptes_bancaires_balance` CHECK (`balance` >= 0);

-- Règle 4.3 : montant minimum de 1 € pour toute opération
ALTER TABLE `transactions`
  ADD CONSTRAINT `chk_transactions_amount` CHECK (`amount` >= 1);

-- Pas de CHECK sur la cohérence type / sender / receiver : MySQL interdit
-- une contrainte CHECK sur une colonne utilisée par une clé étrangère avec
-- ON DELETE SET NULL (erreur 3823). Cette règle est vérifiée par l'API.

-- Mise à jour automatique de users.updated_at par MySQL
-- (les requêtes de l'application ne passent pas toutes par Prisma)
ALTER TABLE `users`
  MODIFY `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0);
