import { Router } from 'express';
import { OperationController } from '../controllers/operation.controller.ts';
import { isAuthenticated } from '../middlewares/auth.middleware.ts';
import { validate } from '../middlewares/validate.middleware.ts';
import { depositSchema, transferSchema, withdrawSchema } from '../validators/operation.validator.ts';

const router = Router();

router.use(isAuthenticated);

/**
 * @openapi
 * /api/operations/depot:
 *   post:
 *     tags: [Opérations]
 *     summary: Dépôt sur un de ses comptes (1 € minimum, 2 décimales maximum)
 *     security: [{ csrf: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           example: { compte_id: 1, amount: '150.00', label: Dépôt espèces }
 *     responses:
 *       201: { description: Dépôt effectué, renvoie le compte mis à jour }
 *       400: { description: Montant invalide }
 *       403: { description: Compte bloqué }
 *       404: { description: Compte introuvable }
 */
router.post('/depot', validate(depositSchema), OperationController.deposit);

/**
 * @openapi
 * /api/operations/retrait:
 *   post:
 *     tags: [Opérations]
 *     summary: Retrait (1 € à 1 000 €, le solde ne peut pas devenir négatif)
 *     security: [{ csrf: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           example: { compte_id: 1, amount: '60.00' }
 *     responses:
 *       201: { description: Retrait effectué, renvoie le compte mis à jour }
 *       400: { description: Montant invalide ou supérieur à 1 000 € }
 *       403: { description: Compte bloqué }
 *       404: { description: Compte introuvable }
 *       409: { description: Solde insuffisant }
 */
router.post('/retrait', validate(withdrawSchema), OperationController.withdraw);

/**
 * @openapi
 * /api/operations/virement:
 *   post:
 *     tags: [Opérations]
 *     summary: Virement vers un de ses comptes (to_compte_id) ou vers un autre client (to_iban)
 *     security: [{ csrf: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           examples:
 *             interne: { value: { from_compte_id: 1, to_compte_id: 2, amount: '100.00' } }
 *             iban: { value: { from_compte_id: 1, to_iban: FR76-YBNK-0003-0002-0000-0000-004, amount: '25.50', label: Remboursement } }
 *     responses:
 *       201: { description: Virement effectué, renvoie le compte débité mis à jour }
 *       400: { description: Données invalides ou même compte source et destinataire }
 *       403: { description: Compte source ou destinataire bloqué }
 *       404: { description: Compte introuvable }
 *       409: { description: Solde insuffisant }
 */
router.post('/virement', validate(transferSchema), OperationController.transfer);

export default router;
