import { StatsModel } from '../models/stats.model.ts';

export const StatsService = {
    // Nombre de clients, nombre de comptes, somme totale des dépôts (+ détails pour les graphiques)
    global() {
        return StatsModel.global();
    },
};
