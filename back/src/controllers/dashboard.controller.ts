import type { Request, Response } from 'express';
import { DashboardService } from '../services/dashboard.service.ts';
import { destroySession } from '../utils/session.ts';

export const DashboardController = {
    async show(req: Request, res: Response) {
        const dashboard = await DashboardService.get(req.session.userId!);

        // Utilisateur supprimé entre-temps (par un admin)
        if (!dashboard) {
            await destroySession(req);
            res.clearCookie('kampusbank.sid');
            res.status(401).json({ message: 'Authentification requise' });
            return;
        }

        res.json(dashboard);
    },
};
