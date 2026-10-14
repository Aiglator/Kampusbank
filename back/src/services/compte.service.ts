import type { TypeCompte } from '../generated/prisma/client.ts';
import { CompteModel, type Compte } from '../models/compte.model.ts';
import { HttpError, notFound } from '../utils/httpError.ts';

export const CompteService = {
    list(userId: number): Promise<Compte[]> {
        return CompteModel.findByUser(userId);
    },

    // Un client ne voit jamais le compte d'un autre : 404 dans ce cas
    async get(id: number, userId: number): Promise<Compte> {
        const compte = await CompteModel.findByIdForUser(id, userId);
        if (!compte) throw notFound('Compte');
        return compte;
    },

    // IBAN FR76-YBNK-… généré automatiquement, solde initial 0 €, statut actif
    create(userId: number, type: TypeCompte): Promise<Compte> {
        return CompteModel.create(userId, type);
    },

    // Suppression uniquement si le solde vaut exactement 0 € et que le compte est actif
    async remove(id: number, userId: number): Promise<void> {
        if (await CompteModel.deleteIfEmpty(id, userId)) return;

        // Rien supprimé : on relit le compte pour donner la bonne raison
        const compte = await this.get(id, userId);
        if (compte.statut === 'bloque') {
            throw new HttpError(403, 'Ce compte est bloqué, contactez votre conseiller');
        }
        throw new HttpError(409, 'Le compte ne peut être supprimé que si son solde vaut 0 €', { balance: compte.balance });
    },
};
