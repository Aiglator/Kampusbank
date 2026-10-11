import type { Request, Response } from 'express';
import { Prisma } from '../generated/prisma/client.ts';
import { ClientModel } from '../models/client.model.ts';
import { CompteModel } from '../models/compte.model.ts';
import type { IdParams } from '../validators/common.validator.ts';
import type { ClientListQuery, DeleteClientInput, UpdateClientInput } from '../validators/client.validator.ts';

const notFound = (res: Response) => res.status(404).json({ message: 'Client introuvable' });

const emailTaken = (res: Response) =>
    res.status(409).json({ message: 'Un compte existe déjà avec cet email', errors: { email: ['Email déjà utilisé'] } });

export const ClientController = {
    // Liste et recherche (?search=) dans la même route
    async list(req: Request, res: Response) {
        res.json(await ClientModel.list(req.query as unknown as ClientListQuery));
    },

    async show(req: Request, res: Response) {
        const { id } = req.params as unknown as IdParams;
        const client = await ClientModel.findById(id);

        if (!client) {
            notFound(res);
            return;
        }

        const [comptes, totalBalance] = await Promise.all([
            CompteModel.findByUser(id),
            CompteModel.totalBalanceByUser(id),
        ]);

        res.json({ client, comptes, totalBalance });
    },

    async update(req: Request, res: Response) {
        const { id } = req.params as unknown as IdParams;
        const data = req.body as UpdateClientInput;

        if (!(await ClientModel.findById(id))) {
            notFound(res);
            return;
        }

        if (data.email && (await ClientModel.emailTakenByOther(data.email, id))) {
            emailTaken(res);
            return;
        }

        try {
            res.json({ client: await ClientModel.update(id, data) });
        } catch (err) {
            // Email pris entre la vérification et la mise à jour
            if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
                emailTaken(res);
                return;
            }
            throw err;
        }
    },

    // Deux temps : sans { confirm: true }, on renvoie ce qui sera supprimé
    // pour que le front l'affiche dans la fenêtre de confirmation
    async remove(req: Request, res: Response) {
        const { id } = req.params as unknown as IdParams;
        const { confirm } = req.body as DeleteClientInput;
        const client = await ClientModel.findById(id);

        if (!client) {
            notFound(res);
            return;
        }

        if (confirm !== true) {
            const [comptes, totalBalance] = await Promise.all([
                CompteModel.findByUser(id),
                CompteModel.totalBalanceByUser(id),
            ]);

            res.status(409).json({
                message: `Confirmer la suppression de ${client.firstname} ${client.lastname} et de ses ${comptes.length} compte(s) ?`,
                code: 'CONFIRMATION_REQUIRED',
                client,
                nb_comptes: comptes.length,
                totalBalance,
            });
            return;
        }

        if (!(await ClientModel.delete(id))) {
            notFound(res);
            return;
        }

        res.status(204).end();
    },
};
