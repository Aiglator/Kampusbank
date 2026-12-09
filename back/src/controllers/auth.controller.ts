import type { Request, Response } from 'express';
import type { PublicUser } from '../models/user.model.ts';
import { generateToken } from '../middlewares/csrf.middleware.ts';
import { AuthService } from '../services/auth.service.ts';
import { JournalService } from '../services/journal.service.ts';
import { destroySession, regenerateSession } from '../utils/session.ts';
import type { LoginInput, RegisterInput, UpdateProfileInput } from '../validators/auth.validator.ts';

// Nouvel identifiant de session à chaque connexion (anti fixation de session).
// L'ancien jeton CSRF disparaît avec l'ancienne session : on en renvoie un nouveau.
const openSession = async (req: Request, user: PublicUser) => {
    await regenerateSession(req);
    req.session.userId = user.id;
    req.session.admin = user.admin;
    req.session.email = user.email;
    return generateToken(req, true);
};

const closeSession = async (req: Request, res: Response) => {
    await destroySession(req);
    res.clearCookie('kampusbank.sid');
};

export const AuthController = {
    async register(req: Request, res: Response) {
        const user = await AuthService.register(req.body as RegisterInput);
        JournalService.log(req, 'auth.register', {}, user);
        res.status(201).json({ user, csrfToken: await openSession(req, user) });
    },

    async login(req: Request, res: Response) {
        const { email } = req.body as LoginInput;
        try {
            const user = await AuthService.login(req.body as LoginInput);
            JournalService.log(req, 'auth.login', {}, user);
            res.json({ user, csrfToken: await openSession(req, user) });
        } catch (err) {
            JournalService.log(req, 'auth.login_failed', { email });
            throw err;
        }
    },

    async logout(req: Request, res: Response) {
        JournalService.log(req, 'auth.logout');
        await closeSession(req, res);
        res.status(204).end();
    },

    async me(req: Request, res: Response) {
        const user = await AuthService.getUser(req.session.userId!);

        // Utilisateur supprimé entre-temps (par un admin)
        if (!user) {
            await closeSession(req, res);
            res.status(401).json({ message: 'Authentification requise' });
            return;
        }

        res.json({ user });
    },

    async updateMe(req: Request, res: Response) {
        const data = req.body as UpdateProfileInput;
        const user = await AuthService.updateProfile(req.session.userId!, data);
        JournalService.log(req, 'auth.profile_update', { fields: Object.keys(data) }, user);
        res.json({ user });
    },

    csrfToken(req: Request, res: Response) {
        res.json({ csrfToken: generateToken(req) });
    },
};
