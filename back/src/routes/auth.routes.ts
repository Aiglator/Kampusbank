import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.ts';
import { isAuthenticated } from '../middlewares/auth.middleware.ts';
import { loginLimiter } from '../middlewares/rateLimit.middleware.ts';
import { validate } from '../middlewares/validate.middleware.ts';
import { loginSchema, registerSchema, updateProfileSchema } from '../validators/auth.validator.ts';

const router = Router();

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Inscription d'un client (ouvre aussi la session)
 *     security: [{ csrf: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [lastname, firstname, email, phone, address, postal_code, city, birth_date, password]
 *             properties:
 *               lastname: { type: string, example: Dupont }
 *               firstname: { type: string, example: Jean }
 *               email: { type: string, example: jean.dupont@mail.fr }
 *               phone: { type: string, example: '0612345678' }
 *               address: { type: string, example: 3 rue des Lilas }
 *               postal_code: { type: string, example: '75011' }
 *               city: { type: string, example: Paris }
 *               birth_date: { type: string, format: date, example: '2001-09-23' }
 *               password: { type: string, example: Password123 }
 *     responses:
 *       201: { description: Compte créé, renvoie l'utilisateur et un nouveau jeton CSRF }
 *       400: { description: Données invalides }
 *       403: { description: Jeton CSRF invalide }
 *       409: { description: Email déjà utilisé }
 */
router.post('/register', validate(registerSchema), AuthController.register);

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Connexion (10 tentatives / 15 min par IP)
 *     security: [{ csrf: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, example: sophie.martin@mail.fr }
 *               password: { type: string, example: Password123 }
 *     responses:
 *       200: { description: Connecté, renvoie l'utilisateur (avec son rôle admin) et un nouveau jeton CSRF }
 *       400: { description: Données invalides }
 *       401: { description: Email ou mot de passe incorrect }
 *       429: { description: Trop de tentatives }
 */
router.post('/login', loginLimiter, validate(loginSchema), AuthController.login);

/**
 * @openapi
 * /api/auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Déconnexion
 *     security: [{ csrf: [] }]
 *     responses:
 *       204: { description: Session détruite }
 *       401: { description: Non connecté }
 */
router.post('/logout', isAuthenticated, AuthController.logout);

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Utilisateur connecté
 *     responses:
 *       200: { description: Utilisateur connecté }
 *       401: { description: Non connecté }
 */
router.get('/me', isAuthenticated, AuthController.me);

/**
 * @openapi
 * /api/auth/me:
 *   patch:
 *     tags: [Auth]
 *     summary: Modifier ses informations personnelles (champs partiels, ni mot de passe ni rôle)
 *     security: [{ csrf: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           example: { phone: '0698765432', city: Marseille, postal_code: '13001' }
 *     responses:
 *       200: { description: Profil modifié }
 *       400: { description: Données invalides }
 *       401: { description: Non connecté }
 *       409: { description: Email déjà utilisé }
 */
router.patch('/me', isAuthenticated, validate(updateProfileSchema), AuthController.updateMe);

export default router;
