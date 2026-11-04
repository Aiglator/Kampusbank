import { prisma } from '../config/prisma.ts';

const MONTHS = 12;

// Clés AAAA-MM des 12 derniers mois, du plus ancien au mois en cours
const lastMonths = () => {
    const now = new Date();
    return Array.from({ length: MONTHS }, (_, i) => {
        const date = new Date(now.getFullYear(), now.getMonth() - (MONTHS - 1 - i), 1);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    });
};

export const StatsModel = {
    async global() {
        const openComptes = { statut: { not: 'ferme' } } as const;

        const [nbClients, nbSuspendus, nbComptes, depots, soldes, comptesParType, depotsParMois] = await Promise.all([
            prisma.user.count({ where: { admin: false, suspended_at: null } }),
            prisma.user.count({ where: { admin: false, suspended_at: { not: null } } }),
            prisma.comptesBancaires.count({ where: openComptes }),
            prisma.transactions.aggregate({ where: { type: 'depot' }, _sum: { amount: true }, _count: true }),
            prisma.comptesBancaires.aggregate({ _sum: { balance: true } }),
            prisma.comptesBancaires.groupBy({ by: ['type'], where: openComptes, _count: true, orderBy: { type: 'asc' } }),
            // Prisma ne sait pas grouper par mois : requête SQL préparée
            prisma.$queryRaw<{ month: string; total: string; nb: string }[]>`
                SELECT DATE_FORMAT(created_at, '%Y-%m') AS month,
                       CAST(SUM(amount) AS CHAR) AS total,
                       CAST(COUNT(*) AS CHAR) AS nb
                FROM transactions
                WHERE type = 'depot'
                  AND created_at >= DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL ${MONTHS - 1} MONTH)
                GROUP BY month`,
        ]);

        // Mois sans dépôt à 0 pour que le graphique ait toujours 12 points
        const byMonth = new Map(depotsParMois.map((row) => [row.month, row]));

        return {
            nb_clients: nbClients, // clients actifs
            nb_suspendus: nbSuspendus,
            nb_comptes: nbComptes, // comptes ouverts
            // Somme de toutes les opérations de dépôt
            total_depots: depots._sum.amount?.toFixed(2) ?? '0.00',
            nb_depots: depots._count,
            // Argent actuellement détenu sur l'ensemble des comptes
            total_soldes: soldes._sum.balance?.toFixed(2) ?? '0.00',
            comptes_par_type: comptesParType.map((row) => ({ type: row.type, nb: row._count })),
            depots_par_mois: lastMonths().map((month) => ({
                month,
                total: Number(byMonth.get(month)?.total ?? 0).toFixed(2),
                nb: Number(byMonth.get(month)?.nb ?? 0),
            })),
        };
    },
};
