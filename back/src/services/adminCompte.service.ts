import type { StatutCompte } from '../generated/prisma/client.ts';
import { AdminCompteModel } from '../models/adminCompte.model.ts';
import { TransactionModel, type Pagination } from '../models/transaction.model.ts';
import { HttpError, notFound } from '../utils/httpError.ts';
import type { AdminCompteListQuery } from '../validators/adminCompte.validator.ts';

// Vue administrateur de tous les comptes bancaires
export const AdminCompteService = {
    list(query: AdminCompteListQuery) {
        return AdminCompteModel.list(query);
    },

    // Historique d'un compte : le sens (credit / debit) est calculé par rapport à ce compte
    async history(id: number, pagination: Pagination) {
        const compte = await AdminCompteModel.findById(id);
        if (!compte) throw notFound('Compte');
        return { compte, ...(await TransactionModel.findByComptes([id], pagination)) };
    },

    // Un compte bloqué ne peut plus faire aucune opération (voir OperationService)
    async setStatut(id: number, statut: StatutCompte) {
        const current = await AdminCompteModel.findById(id);
        if (!current) throw notFound('Compte');
        if (current.statut === 'ferme') throw new HttpError(409, 'Un compte fermé ne peut plus changer de statut');

        return (await AdminCompteModel.setStatut(id, statut))!;
    },
};
