import { CompteModel } from '../models/compte.model.ts';
import { TransactionModel, type Pagination } from '../models/transaction.model.ts';
import { CompteService } from './compte.service.ts';

export const TransactionService = {
    // Historique de tous les comptes du client
    async historyForUser(userId: number, pagination: Pagination) {
        const compteIds = await CompteModel.idsByUser(userId);
        return TransactionModel.findByComptes(compteIds, pagination);
    },

    // Historique d'un seul de ses comptes : le sens est calculé par rapport à ce compte
    async historyForCompte(id: number, userId: number, pagination: Pagination) {
        const compte = await CompteService.get(id, userId);
        return { compte, ...(await TransactionModel.findByComptes([id], pagination)) };
    },
};
