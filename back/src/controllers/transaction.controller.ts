import type { Request, Response } from 'express';
import { CompteModel } from '../models/compte.model.ts';
import { TransactionModel } from '../models/transaction.model.ts';
import type { CompteIdParams } from '../validators/compte.validator.ts';
import type { HistoryQuery } from '../validators/transaction.validator.ts';

export const TransactionController = {
    // Historique de tous les comptes du client
    async listForUser(req: Request, res: Response) {
        const pagination = req.query as unknown as HistoryQuery;
        const compteIds = await CompteModel.idsByUser(req.session.userId!);

        res.json(await TransactionModel.findByComptes(compteIds, pagination));
    },

    // Historique d'un seul compte : le sens est calculé par rapport à ce compte
    async listForCompte(req: Request, res: Response) {
        const { id } = req.params as unknown as CompteIdParams;
        const pagination = req.query as unknown as HistoryQuery;
        const compte = await CompteModel.findByIdForUser(id, req.session.userId!);

        if (!compte) {
            res.status(404).json({ message: 'Compte introuvable' });
            return;
        }

        res.json({ compte, ...(await TransactionModel.findByComptes([id], pagination)) });
    },
};
