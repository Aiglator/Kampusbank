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

        // Les montants Decimal sont renvoyés en chaîne ("1250.50") pour ne rien perdre en précision
        res.json({
            user,
            comptes: comptes.map((compte) => ({ ...compte, balance: compte.balance.toFixed(2) })),
            totalBalance,
        });
    },
};
