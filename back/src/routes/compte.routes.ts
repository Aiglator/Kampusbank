import { Router } from 'express';
import { CompteController } from '../controllers/compte.controller.ts';
import { TransactionController } from '../controllers/transaction.controller.ts';
import { isAuthenticated } from '../middlewares/auth.middleware.ts';
import { validate } from '../middlewares/validate.middleware.ts';
import { compteIdSchema, createCompteSchema } from '../validators/compte.validator.ts';
import { historyQuerySchema } from '../validators/transaction.validator.ts';

const router = Router();

router.use(isAuthenticated);

/**
 * @openapi
 * /api/comptes:
 *   get:
 *     tags: [Comptes]
 *     summary: Liste des comptes du client connecté
 *     responses:
 *       200:
 *         description: Comptes du client
 *         content:
 *           application/json:
 *             example:
 *               comptes:
 *                 - { id: 1, iban: FR76-YBNK-0002-0001-0000-0000-001, type: courant, balance: '2200.00', statut: actif, created_at: '2026-07-12T16:42:08.000Z' }
 *       401: { description: Non connecté }
 *   post:
 *     tags: [Comptes]
 *     summary: Ouvrir un compte (IBAN généré automatiquement, solde à 0 €)
 *     security: [{ csrf: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [type]
 *             properties:
 *               type: { type: string, enum: [courant, livret_a, pel] }
 *     responses:
 *       201: { description: Compte créé }
 *       400: { description: Type de compte invalide }
 *       401: { description: Non connecté }
 */
router.get('/', CompteController.list);
router.post('/', validate(createCompteSchema), CompteController.create);

/**
 * @openapi
 * /api/comptes/{id}:
 *   parameters:
 *     - { in: path, name: id, required: true, schema: { type: integer } }
 *   get:
 *     tags: [Comptes]
 *     summary: Détail d'un compte (solde, type, IBAN, date de création)
 *     responses:
 *       200: { description: Détail du compte }
 *       401: { description: Non connecté }
 *       404: { description: Compte introuvable ou appartenant à un autre client }
 *   delete:
 *     tags: [Comptes]
 *     summary: Fermer un compte (uniquement si solde = 0 € et compte actif). Il est conservé en base avec son historique
 *     security: [{ csrf: [] }]
 *     responses:
 *       204: { description: Compte fermé }
 *       401: { description: Non connecté }
 *       403: { description: Compte bloqué }
 *       404: { description: Compte introuvable }
 *       409: { description: Solde différent de 0 € }
 */
router.get('/:id', validate(compteIdSchema, 'params'), CompteController.show);
router.delete('/:id', validate(compteIdSchema, 'params'), CompteController.remove);

/**
 * @openapi
 * /api/comptes/{id}/transactions:
 *   get:
 *     tags: [Historique]
 *     summary: Historique des transactions d'un compte (sens credit / debit par rapport à ce compte)
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20, maximum: 100 } }
 *     responses:
 *       200: { description: Le compte, ses transactions et la pagination }
 *       400: { description: Identifiant ou pagination invalide }
 *       401: { description: Non connecté }
 *       404: { description: Compte introuvable }
 */
router.get(
    '/:id/transactions',
    validate(compteIdSchema, 'params'),
    validate(historyQuerySchema, 'query'),
    TransactionController.listForCompte,
);

export default router;
