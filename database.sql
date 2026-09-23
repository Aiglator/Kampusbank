-- =====================================================
-- Kampusbank - Schéma de la base de données (MySQL 8+)
-- =====================================================

CREATE DATABASE IF NOT EXISTS kampusbank
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE kampusbank;

-- Suppression dans l'ordre inverse des dépendances
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS comptes_bancaires;
DROP TABLE IF EXISTS `User`;

-- -----------------------------------------------------
-- Table User
-- -----------------------------------------------------
CREATE TABLE `User` (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  lastname    VARCHAR(100) NOT NULL,
  firstname   VARCHAR(100) NOT NULL,
  email       VARCHAR(254) NOT NULL,
  phone       VARCHAR(20)  NULL,
  postal      VARCHAR(10)  NULL,
  password    VARCHAR(255) NOT NULL,
  admin       BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_user_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------
-- Table comptes_bancaires
-- -----------------------------------------------------
CREATE TABLE comptes_bancaires (
  id                     INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  reference_utilisateur  INT UNSIGNED  NOT NULL,
  iban                   VARCHAR(34)   NOT NULL,
  type                   ENUM('courant','livret_a','pel') NOT NULL,
  balance                DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  statut                 ENUM('actif','bloque') NOT NULL DEFAULT 'actif',
  created_at             DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_compte_iban (iban),

  CONSTRAINT fk_compte_user
    FOREIGN KEY (reference_utilisateur) REFERENCES `User`(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,

  CONSTRAINT chk_balance_positive CHECK (balance >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------
-- Table transactions
-- -----------------------------------------------------
CREATE TABLE transactions (
  id                           INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  comptes_bancaires_sender     INT UNSIGNED  NULL,
  comptes_bancaires_receiver   INT UNSIGNED  NULL,
  type                         ENUM('deposit','withdrawal','transfer') NOT NULL,
  amount                       DECIMAL(15,2) NOT NULL,
  status                       ENUM('pending','completed','failed') NOT NULL DEFAULT 'pending',
  created_at                   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  INDEX idx_tx_created (created_at),

  -- Pas de ON DELETE : RESTRICT par défaut (on ne supprime pas un compte avec historique)
  CONSTRAINT fk_tx_sender
    FOREIGN KEY (comptes_bancaires_sender) REFERENCES comptes_bancaires(id),
  CONSTRAINT fk_tx_receiver
    FOREIGN KEY (comptes_bancaires_receiver) REFERENCES comptes_bancaires(id),

  CONSTRAINT chk_amount_positive CHECK (amount > 0),
  CONSTRAINT chk_type_coherence CHECK (
       (type = 'deposit'    AND comptes_bancaires_sender IS NULL
                            AND comptes_bancaires_receiver IS NOT NULL)
    OR (type = 'withdrawal' AND comptes_bancaires_sender IS NOT NULL
                            AND comptes_bancaires_receiver IS NULL)
    OR (type = 'transfer'   AND comptes_bancaires_sender IS NOT NULL
                            AND comptes_bancaires_receiver IS NOT NULL
                            AND comptes_bancaires_sender <> comptes_bancaires_receiver)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;