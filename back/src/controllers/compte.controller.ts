import type { Request, Response } from 'express';
import { CompteService } from '../services/compte.service.ts';
import { JournalService } from '../services/journal.service.ts';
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
        const compte = await CompteService.create(req.session.userId!, type);
        JournalService.log(req, 'compte.create', { type, iban: compte.iban });
        res.status(201).json({ compte });
    },

    async remove(req: Request, res: Response) {
        const { id } = req.params as unknown as CompteIdParams;
        await CompteService.remove(id, req.session.userId!);
        JournalService.log(req, 'compte.delete', { compte_id: id });
        res.status(204).end();
    },
};
