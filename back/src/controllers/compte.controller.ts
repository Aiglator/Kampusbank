import type { Request, Response } from 'express';
import { CompteModel } from '../models/compte.model.ts';
import type { CompteIdParams, CreateCompteInput } from '../validators/compte.validator.ts';

const notFound = (res: Response) => res.status(404).json({ message: 'Compte introuvable' });

export const CompteController = {
    async list(req: Request, res: Response) {
        res.json({ comptes: await CompteModel.findByUser(req.session.userId!) });
    },

    async show(req: Request, res: Response) {
        const { id } = req.params as unknown as CompteIdParams;
        const compte = await CompteModel.findByIdForUser(id, req.session.userId!);

        if (!compte) {
            notFound(res);
            return;
        }

        res.json({ compte });
    },

    async create(req: Request, res: Response) {
        const { type } = req.body as CreateCompteInput;
        const compte = await CompteModel.create(req.session.userId!, type);

        res.status(201).json({ compte });
    },

    async remove(req: Request, res: Response) {
        const { id } = req.params as unknown as CompteIdParams;
        const userId = req.session.userId!;

        if (await CompteModel.deleteIfEmpty(id, userId)) {
            res.status(204).end();
            return;
        }

        // Rien supprimé : on relit le compte pour donner la bonne raison
        const compte = await CompteModel.findByIdForUser(id, userId);

        if (!compte) {
            notFound(res);
        } else if (compte.statut === 'bloque') {
            res.status(403).json({ message: 'Ce compte est bloqué, contactez votre conseiller' });
        } else {
            res.status(409).json({ message: 'Le compte ne peut être supprimé que si son solde vaut 0 €', balance: compte.balance });
        }
    },
};
