import { Router } from 'express';
import { AdminCompteController } from '../controllers/adminCompte.controller.ts';
import { ClientController } from '../controllers/client.controller.ts';
import { JournalController } from '../controllers/journal.controller.ts';
import { StatsController } from '../controllers/stats.controller.ts';
import { isAdmin } from '../middlewares/auth.middleware.ts';
import { validate } from '../middlewares/validate.middleware.ts';
import { clientListQuerySchema, suspendClientSchema, updateClientSchema } from '../validators/client.validator.ts';
import { adminCompteListQuerySchema, updateStatutSchema } from '../validators/adminCompte.validator.ts';
import { idParamSchema, paginationSchema } from '../validators/common.validator.ts';
import { journalQuerySchema } from '../validators/journal.validator.ts';

const router = Router();

router.use(isAdmin);

/**
 * @openapi
 * /api/admin/clients:
 *   get:
 *     tags: [Admin - Clients]
 *     summary: Liste des clients, avec recherche par nom, prénom, email ou IBAN
 *     parameters:
 *       - { in: query, name: search, schema: { type: string }, description: "Plusieurs mots possibles, ex. « sophie martin » ou « 0002-0001 »" }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20, maximum: 100 } }
 *     responses:
 *       200: { description: "Clients (avec nb_comptes) et pagination" }
 *       401: { description: Non connecté }
 *       403: { description: Réservé aux administrateurs }
 */
router.get('/clients', validate(clientListQuerySchema, 'query'), ClientController.list);

/**
 * @openapi
 * /api/admin/clients/{id}:
 *   parameters:
 *     - { in: path, name: id, required: true, schema: { type: integer } }
 *   get:
 *     tags: [Admin - Clients]
 *     summary: Détail d'un client et de ses comptes
 *     responses:
 *       200: { description: Client, comptes et solde total }
 *       404: { description: Client introuvable }
 *   patch:
 *     tags: [Admin - Clients]
 *     summary: Modifier les informations d'un client (champs partiels, ni mot de passe ni rôle)
 *     security: [{ csrf: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               lastname: { type: string }
 *               firstname: { type: string }
 *               email: { type: string }
 *               phone: { type: string }
 *               address: { type: string }
 *               postal_code: { type: string }
 *               city: { type: string }
 *               birth_date: { type: string, format: date }
 *           example: { city: Marseille, postal_code: '13001' }
 *     responses:
 *       200: { description: Client modifié }
 *       400: { description: Données invalides }
 *       404: { description: Client introuvable }
 *       409: { description: Email déjà utilisé }
 */
router.get('/clients/:id', validate(idParamSchema, 'params'), ClientController.show);
router.patch('/clients/:id', validate(idParamSchema, 'params'), validate(updateClientSchema), ClientController.update);

/**
 * @openapi
 * /api/admin/clients/{id}/suspendre:
 *   post:
 *     tags: [Admin - Clients]
 *     summary: Suspendre un client (en deux temps). Aucune donnée n'est supprimée
 *     description: Sans { confirm true }, renvoie 409 CONFIRMATION_REQUIRED avec le client, son nombre de comptes et son solde total. Avec { confirm true }, suspend. Le client ne peut plus se connecter, ses sessions sont coupées et ses comptes ne reçoivent plus de virements.
 *     security: [{ csrf: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       content:
 *         application/json:
 *           example: { confirm: true }
 *     responses:
 *       204: { description: Client suspendu }
 *       404: { description: Client introuvable }
 *       409: { description: Confirmation requise ou client déjà suspendu }
 */
router.post('/clients/:id/suspendre', validate(idParamSchema, 'params'), validate(suspendClientSchema), ClientController.suspend);

/**
 * @openapi
 * /api/admin/clients/{id}/reactiver:
 *   post:
 *     tags: [Admin - Clients]
 *     summary: Réactiver un client suspendu
 *     security: [{ csrf: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       204: { description: Client réactivé }
 *       404: { description: Client introuvable }
 *       409: { description: Client non suspendu }
 */
router.post('/clients/:id/reactiver', validate(idParamSchema, 'params'), ClientController.reactivate);

/**
 * @openapi
 * /api/admin/stats:
 *   get:
 *     tags: [Admin - Statistiques]
 *     summary: Statistiques globales (pour les graphiques Chart.js)
 *     description: "total_depots : somme des opérations de dépôt ; total_soldes : argent actuellement sur l'ensemble des comptes"
 *     responses:
 *       200:
 *         description: Statistiques
 *         content:
 *           application/json:
 *             example:
 *               nb_clients: 9
 *               nb_comptes: 16
 *               total_depots: '25350.00'
 *               nb_depots: 17
 *               total_soldes: '21950.00'
 *               comptes_par_type: [{ type: courant, nb: 9 }, { type: livret_a, nb: 4 }, { type: pel, nb: 3 }]
 *               depots_par_mois: [{ month: '2026-09', total: '2300.00', nb: 2 }]
 *       401: { description: Non connecté }
 *       403: { description: Réservé aux administrateurs }
 */
router.get('/stats', StatsController.show);

/**
 * @openapi
 * /api/admin/comptes:
 *   get:
 *     tags: [Admin - Comptes]
 *     summary: Tous les comptes bancaires avec leur titulaire (recherche par IBAN ou titulaire, filtre par statut)
 *     parameters:
 *       - { in: query, name: search, schema: { type: string } }
 *       - { in: query, name: statut, schema: { type: string, enum: [actif, bloque] } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20, maximum: 100 } }
 *     responses:
 *       200: { description: Comptes (avec owner) et pagination }
 *       401: { description: Non connecté }
 *       403: { description: Réservé aux administrateurs }
 */
router.get('/comptes', validate(adminCompteListQuerySchema, 'query'), AdminCompteController.list);

/**
 * @openapi
 * /api/admin/comptes/{id}/transactions:
 *   get:
 *     tags: [Admin - Comptes]
 *     summary: Historique des transactions d'un compte
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20, maximum: 100 } }
 *     responses:
 *       200: { description: Le compte (avec owner), ses transactions et la pagination }
 *       404: { description: Compte introuvable }
 */
router.get(
    '/comptes/:id/transactions',
    validate(idParamSchema, 'params'),
    validate(paginationSchema, 'query'),
    AdminCompteController.transactions,
);

/**
 * @openapi
 * /api/admin/comptes/{id}/statut:
 *   patch:
 *     tags: [Admin - Comptes]
 *     summary: Bloquer ou débloquer un compte (un compte bloqué ne peut faire aucune opération)
 *     security: [{ csrf: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           example: { statut: bloque }
 *     responses:
 *       200: { description: Compte mis à jour }
 *       400: { description: Statut invalide }
 *       404: { description: Compte introuvable }
 */
router.patch('/comptes/:id/statut', validate(idParamSchema, 'params'), validate(updateStatutSchema), AdminCompteController.setStatut);

/**
 * @openapi
 * /api/admin/journal:
 *   get:
 *     tags: [Admin - Journal]
 *     summary: Journal d'activité stocké dans MongoDB (connexions, opérations, actions admin), le plus récent d'abord
 *     description: "enabled : false si MongoDB n'est pas configuré (K_BACK_MONGO_URL) ou injoignable"
 *     parameters:
 *       - { in: query, name: type, schema: { type: string, enum: [auth, compte, operation, admin] } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20, maximum: 100 } }
 *     responses:
 *       200:
 *         description: Événements et pagination
 *         content:
 *           application/json:
 *             example:
 *               enabled: true
 *               entries: [{ at: '2026-10-14T09:12:00.000Z', type: operation.virement, user_id: 2, email: null, admin: false, ip: '::1', details: { amount: '25.00', from: FR76-YBNK-0002-0001-0000-0000-001, to: FR76-YBNK-0003-0002-0000-0000-004 } }]
 *               pagination: { page: 1, limit: 20, total: 1, pages: 1 }
 */
router.get('/journal', validate(journalQuerySchema, 'query'), JournalController.list);

export default router;
