import { CompteModel } from '../models/compte.model.ts';
import { UserModel } from '../models/user.model.ts';

export const DashboardService = {
    // Informations personnelles, comptes et solde total ; null si l'utilisateur n'existe plus
    async get(userId: number) {
        const [user, comptes, totalBalance] = await Promise.all([
            UserModel.findById(userId),
            CompteModel.findByUser(userId),
            CompteModel.totalBalanceByUser(userId),
        ]);

        return user && { user, comptes, totalBalance };
    },
};
