import { Prisma } from '../generated/prisma/client.ts';
import { ClientModel } from '../models/client.model.ts';
import { CompteModel } from '../models/compte.model.ts';
import { emailTaken, HttpError, notFound } from '../utils/httpError.ts';
import type { ClientListQuery, UpdateClientInput } from '../validators/client.validator.ts';

// Vue administrateur des clients (utilisateurs non admin)
export const ClientService = {
    list(query: ClientListQuery) {
        return ClientModel.list(query);
    },

    async get(id: number) {
        const client = await ClientModel.findById(id);
        if (!client) throw notFound('Client');
        return client;
    },

    // Fiche client : ses comptes et son solde total
    async show(id: number) {
        const client = await this.get(id);
        const [comptes, totalBalance] = await Promise.all([CompteModel.findAllByUser(id), CompteModel.totalBalanceByUser(id)]);
        return { client, comptes, totalBalance };
    },

    async update(id: number, data: UpdateClientInput) {
        await this.get(id);
        if (data.email && (await ClientModel.emailTakenByOther(data.email, id))) throw emailTaken();

        try {
            return await ClientModel.update(id, data);
        } catch (err) {
            // Email pris entre la vérification et la mise à jour
            if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') throw emailTaken();
            throw err;
        }
    },

    // Un client n'est jamais supprimé : ses données sont conservées, il ne peut plus se connecter
    // et ses comptes ne reçoivent plus de virements. Réversible avec reactivate().
    // Deux temps : sans confirmation, on renvoie (409) le résumé pour que le front
    // l'affiche dans la fenêtre de confirmation ; avec confirmation, on suspend.
    async suspend(id: number, confirm: boolean | undefined) {
        const { client, comptes, totalBalance } = await this.show(id);
        const nbComptes = comptes.filter((compte) => compte.statut !== 'ferme').length;

        if (client.suspended_at) throw new HttpError(409, 'Ce client est déjà suspendu');

        if (confirm !== true) {
            throw new HttpError(409, `Confirmer la suspension de ${client.firstname} ${client.lastname} ?`, {
                code: 'CONFIRMATION_REQUIRED',
                client,
                nb_comptes: nbComptes,
                totalBalance,
            });
        }

        if (!(await ClientModel.suspend(id))) throw notFound('Client');
    },

    async reactivate(id: number) {
        await this.get(id);
        if (!(await ClientModel.reactivate(id))) throw new HttpError(409, 'Ce client n\'est pas suspendu');
    },
};
