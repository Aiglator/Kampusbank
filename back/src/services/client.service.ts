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
        const [comptes, totalBalance] = await Promise.all([CompteModel.findByUser(id), CompteModel.totalBalanceByUser(id)]);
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

    // Deux temps : sans confirmation, on renvoie (409) ce qui sera supprimé pour que
    // le front l'affiche dans la fenêtre de confirmation ; avec confirmation, on supprime.
    async remove(id: number, confirm: boolean | undefined) {
        const { client, comptes, totalBalance } = await this.show(id);

        if (confirm !== true) {
            throw new HttpError(409, `Confirmer la suppression de ${client.firstname} ${client.lastname} et de ses ${comptes.length} compte(s) ?`, {
                code: 'CONFIRMATION_REQUIRED',
                client,
                nb_comptes: comptes.length,
                totalBalance,
            });
        }

        if (!(await ClientModel.delete(id))) throw notFound('Client');
    },
};
