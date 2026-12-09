import { Router } from 'express';
import { DashboardController } from '../controllers/dashboard.controller.ts';
import { isAuthenticated } from '../middlewares/auth.middleware.ts';

const router = Router();

/**
 * @openapi
 * /api/dashboard:
 *   get:
 *     tags: [Client]
 *     summary: Tableau de bord du client connecté (informations personnelles et comptes bancaires)
 *     responses:
 *       200:
 *         description: Informations du client, ses comptes et le solde total
 *         content:
 *           application/json:
 *             example:
 *               user: { id: 2, lastname: Martin, firstname: Sophie, email: sophie.martin@mail.fr, phone: '0612345678', address: 12 avenue de la République, postal_code: '69001', city: Lyon, birth_date: '1998-06-15T00:00:00.000Z', admin: false, created_at: '2026-07-11T10:00:00.000Z' }
 *               comptes:
 *                 - { id: 1, iban: FR76-YBNK-0000-0000-0000-0000-001, type: courant, balance: '1250.50', statut: actif, created_at: '2026-07-11T10:00:00.000Z' }
 *               totalBalance: '1250.50'
 *       401: { description: Non connecté }
 */
router.get('/', isAuthenticated, DashboardController.show);

export default router;
