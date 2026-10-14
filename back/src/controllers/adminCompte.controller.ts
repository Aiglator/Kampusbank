import type { Request, Response } from 'express';
import { AdminCompteModel } from '../models/adminCompte.model.ts';
import { TransactionModel } from '../models/transaction.model.ts';
import type { AdminCompteListQuery, UpdateStatutInput } from '../validators/adminCompte.validator.ts';
import type { IdParams, Pagination } from '../validators/common.validator.ts';

const notFound = (res: Response) => res.status(404).json({ message: 'Compte introuvable' });

export const AdminCompteController = {
    async list(req: Request, res: Response) {
        res.json(await AdminCompteModel.list(req.query as unknown as AdminCompteListQuery));
    },

    // Historique d'un compte : le sens (credit / debit) est calculé par rapport à ce compte
    async transactions(req: Request, res: Response) {
        const { id } = req.params as unknown as IdParams;
        const compte = await AdminCompteModel.findById(id);

        if (!compte) {
            notFound(res);
            return;
        }

        res.json({ compte, ...(await TransactionModel.findByComptes([id], req.query as unknown as Pagination)) });
    },

    async setStatut(req: Request, res: Response) {
        const { id } = req.params as unknown as IdParams;
        const { statut } = req.body as UpdateStatutInput;
        const compte = await AdminCompteModel.setStatut(id, statut);

        if (!compte) {
            notFound(res);
            return;
        }

        res.json({ compte });
    },
};
