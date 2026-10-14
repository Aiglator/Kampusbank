import type { Request, Response } from 'express';
import { CompteService } from '../services/compte.service.ts';
import type { CompteIdParams, CreateCompteInput } from '../validators/compte.validator.ts';

export const CompteController = {
    async list(req: Request, res: Response) {
        res.json({ comptes: await CompteService.list(req.session.userId!) });
    },

    async show(req: Request, res: Response) {
        const { id } = req.params as unknown as CompteIdParams;
        res.json({ compte: await CompteService.get(id, req.session.userId!) });
    },

    async create(req: Request, res: Response) {
        const { type } = req.body as CreateCompteInput;
        res.status(201).json({ compte: await CompteService.create(req.session.userId!, type) });
    },

    async remove(req: Request, res: Response) {
        const { id } = req.params as unknown as CompteIdParams;
        await CompteService.remove(id, req.session.userId!);
        res.status(204).end();
    },
};
