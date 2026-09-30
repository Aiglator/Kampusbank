-- CreateTable
CREATE TABLE `users` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `lastname` VARCHAR(100) NOT NULL,
    `firstname` VARCHAR(100) NOT NULL,
    `email` VARCHAR(254) NOT NULL,
    `phone` CHAR(10) NOT NULL,
    `address` VARCHAR(255) NOT NULL,
    `postal_code` VARCHAR(10) NOT NULL,
    `city` VARCHAR(100) NOT NULL,
    `birth_date` DATE NOT NULL,
    `password` VARCHAR(255) NOT NULL,
    `admin` BOOLEAN NOT NULL DEFAULT false,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `comptes_bancaires` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `reference_utilisateur` INTEGER UNSIGNED NOT NULL,
    `iban` VARCHAR(34) NOT NULL,
    `type` ENUM('courant', 'livret_a', 'pel') NOT NULL,
    `balance` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `statut` ENUM('actif', 'bloque') NOT NULL DEFAULT 'actif',
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `comptes_bancaires_iban_key`(`iban`),
    INDEX `comptes_bancaires_reference_utilisateur_idx`(`reference_utilisateur`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `transactions` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `comptes_bancaires_sender` INTEGER UNSIGNED NULL,
    `comptes_bancaires_receiver` INTEGER UNSIGNED NULL,
    `type` ENUM('depot', 'retrait', 'virement') NOT NULL,
    `amount` DECIMAL(15, 2) NOT NULL,
    `label` VARCHAR(255) NULL,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `transactions_comptes_bancaires_sender_idx`(`comptes_bancaires_sender`),
    INDEX `transactions_comptes_bancaires_receiver_idx`(`comptes_bancaires_receiver`),
    INDEX `transactions_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sessions` (
    `session_id` VARCHAR(128) NOT NULL,
    `expires` INTEGER UNSIGNED NOT NULL,
    `data` MEDIUMTEXT NULL,

    PRIMARY KEY (`session_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `comptes_bancaires` ADD CONSTRAINT `comptes_bancaires_reference_utilisateur_fkey` FOREIGN KEY (`reference_utilisateur`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_comptes_bancaires_sender_fkey` FOREIGN KEY (`comptes_bancaires_sender`) REFERENCES `comptes_bancaires`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_comptes_bancaires_receiver_fkey` FOREIGN KEY (`comptes_bancaires_receiver`) REFERENCES `comptes_bancaires`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
