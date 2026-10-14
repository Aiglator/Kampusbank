import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { UserModel } from '../models/user.model.ts';
import { generateToken } from '../middlewares/csrf.middleware.ts';
import { destroySession, regenerateSession } from '../utils/session.ts';
import type { LoginInput, RegisterInput, UpdateProfileInput } from '../validators/auth.validator.ts';

const BCRYPT_ROUNDS = 10;

// Comparé quand l'email est inconnu : même temps de réponse qu'avec un vrai compte
const DUMMY_HASH = '$2b$10$tiKQrUPNNa46t.v/eLHv/u5VAiWSFQzq6POjq3hNVJKeEAOtvDE5S';

// Nouvel identifiant de session à chaque connexion (anti fixation de session).
// L'ancien jeton CSRF disparaît avec l'ancienne session : on en renvoie un nouveau.
const openSession = async (req: Request, user: { id: number; admin: boolean }) => {
    await regenerateSession(req);
    req.session.userId = user.id;
    req.session.admin = user.admin;
    return generateToken(req, true);
};

export const AuthController = {
    async register(req: Request, res: Response) {
        const { password, ...data } = req.body as RegisterInput;

        if (await UserModel.emailExists(data.email)) {
            res.status(409).json({ message: 'Un compte existe déjà avec cet email', errors: { email: ['Email déjà utilisé'] } });
            return;
        }

        const user = await UserModel.create({ ...data, password: await bcrypt.hash(password, BCRYPT_ROUNDS) });
        const csrfToken = await openSession(req, user);

        res.status(201).json({ user, csrfToken });
    },

    async login(req: Request, res: Response) {
        const { email, password } = req.body as LoginInput;

        const found = await UserModel.findByEmailWithPassword(email);
        const valid = await bcrypt.compare(password, found?.password ?? DUMMY_HASH);

        if (!found || !valid) {
            res.status(401).json({ message: 'Email ou mot de passe incorrect' });
            return;
        }

        const { password: _, ...user } = found;
        const csrfToken = await openSession(req, user);

        res.json({ user, csrfToken });
    },

    async logout(req: Request, res: Response) {
        await destroySession(req);
        res.clearCookie('kampusbank.sid');
        res.status(204).end();
    },

    async me(req: Request, res: Response) {
        const user = await UserModel.findById(req.session.userId!);

        // Utilisateur supprimé entre-temps (par un admin)
        if (!user) {
            await destroySession(req);
            res.clearCookie('kampusbank.sid');
            res.status(401).json({ message: 'Authentification requise' });
            return;
        }

        res.json({ user });
    },

    async updateMe(req: Request, res: Response) {
        const userId = req.session.userId!;
        const data = req.body as UpdateProfileInput;

        if (data.email && (await UserModel.emailTakenByOther(data.email, userId))) {
            res.status(409).json({ message: 'Un compte existe déjà avec cet email', errors: { email: ['Email déjà utilisé'] } });
            return;
        }

        res.json({ user: await UserModel.update(userId, data) });
    },

    csrfToken(req: Request, res: Response) {
        res.json({ csrfToken: generateToken(req) });
    },
};
