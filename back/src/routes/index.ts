import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.ts';
import adminRoutes from './admin.routes.ts';
import authRoutes from './auth.routes.ts';
import compteRoutes from './compte.routes.ts';
import dashboardRoutes from './dashboard.routes.ts';
import operationRoutes from './operation.routes.ts';
import transactionRoutes from './transaction.routes.ts';

const router = Router();

/**
 * @openapi
 * /api/csrf-token:
 *   get:
 *     tags: [Auth]
 *     summary: Jeton CSRF à envoyer dans l'en-tête x-csrf-token des requêtes POST / PUT / PATCH / DELETE
 *     responses:
 *       200: { description: Jeton CSRF de la session }
 */
router.get('/csrf-token', AuthController.csrfToken);

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/comptes', compteRoutes);
router.use('/transactions', transactionRoutes);
router.use('/operations', operationRoutes);
router.use('/admin', adminRoutes);

export default router;
