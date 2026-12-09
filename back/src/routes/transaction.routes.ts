import { Router } from 'express';
import { TransactionController } from '../controllers/transaction.controller.ts';
import { isAuthenticated } from '../middlewares/auth.middleware.ts';
import { validate } from '../middlewares/validate.middleware.ts';
import { historyQuerySchema } from '../validators/transaction.validator.ts';

const router = Router();

/**
 * @openapi
 * /api/transactions:
 *   get:
 *     tags: [Historique]
 *     summary: Historique des transactions de tous les comptes du client (les plus récentes d'abord)
 *     parameters:
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20, maximum: 100 } }
 *     responses:
 *       200:
 *         description: "sens : credit (reçu), debit (sorti) ou interne (virement entre ses propres comptes)"
 *         content:
 *           application/json:
 *             example:
 *               transactions:
 *                 - { id: 12, type: virement, sens: debit, amount: '150.00', label: Loyer, sender_iban: FR76-YBNK-0002-0001-0000-0000-001, receiver_iban: FR76-YBNK-0005-0001-0000-0000-006, created_at: '2026-09-01T10:00:00.000Z' }
 *               pagination: { page: 1, limit: 20, total: 1, pages: 1 }
 *       400: { description: Pagination invalide }
 *       401: { description: Non connecté }
 */
router.get('/', isAuthenticated, validate(historyQuerySchema, 'query'), TransactionController.listForUser);

export default router;
