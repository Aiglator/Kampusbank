import type { Request, Response } from 'express';
import { CompteModel } from '../models/compte.model.ts';
import { UserModel } from '../models/user.model.ts';
import { destroySession } from '../utils/session.ts';

export const DashboardController = {
    async show(req: Request, res: Response) {
        const userId = req.session.userId!;

        const [user, comptes, totalBalance] = await Promise.all([
            UserModel.findById(userId),
            CompteModel.findByUser(userId),
            CompteModel.totalBalanceByUser(userId),
        ]);

        // Utilisateur supprimé entre-temps (par un admin)
        if (!user) {
            await destroySession(req);
            res.clearCookie('kampusbank.sid');
            res.status(401).json({ message: 'Authentification requise' });
            return;
        }

        res.json({ user, comptes, totalBalance });
    },
};
