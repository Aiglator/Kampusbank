import type { Request, Response } from 'express';
import { AdminCompteService } from '../services/adminCompte.service.ts';
import type { AdminCompteListQuery, UpdateStatutInput } from '../validators/adminCompte.validator.ts';
import type { IdParams, Pagination } from '../validators/common.validator.ts';

export const AdminCompteController = {
    async list(req: Request, res: Response) {
        res.json(await AdminCompteService.list(req.query as unknown as AdminCompteListQuery));
    },

    async transactions(req: Request, res: Response) {
        const { id } = req.params as unknown as IdParams;
        res.json(await AdminCompteService.history(id, req.query as unknown as Pagination));
    },

    async setStatut(req: Request, res: Response) {
        const { id } = req.params as unknown as IdParams;
        res.json({ compte: await AdminCompteService.setStatut(id, (req.body as UpdateStatutInput).statut) });
    },
};
