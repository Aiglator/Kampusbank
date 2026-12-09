import type { NextFunction, Request, Response } from 'express';
import { UserModel } from '../models/user.model.ts';
import { destroySession } from '../utils/session.ts';

// Session valide et utilisateur toujours actif (pas suspendu entre-temps).
// Répond 401 et renvoie false sinon.
const checkSession = async (req: Request, res: Response): Promise<boolean> => {
    if (!req.session.userId) {
        res.status(401).json({ message: 'Authentification requise' });
        return false;
    }
    if (!(await UserModel.isActive(req.session.userId))) {
        await destroySession(req);
        res.clearCookie('kampusbank.sid');
        res.status(401).json({ message: 'Authentification requise' });
        return false;
    }
    return true;
};

export const isAuthenticated = async (req: Request, res: Response, next: NextFunction) => {
    if (await checkSession(req, res)) next();
};

export const isAdmin = async (req: Request, res: Response, next: NextFunction) => {
    if (!(await checkSession(req, res))) return;
    if (!req.session.admin) {
        res.status(403).json({ message: 'Accès réservé aux administrateurs' });
        return;
    }
    next();
};
