import { prisma } from '../config/prisma.ts';
import type { Prisma } from '../generated/prisma/client.ts';

const compteFields = {
    id: true,
    iban: true,
    type: true,
    balance: true,
    statut: true,
    created_at: true,
} satisfies Prisma.ComptesBancairesSelect;

export type Compte = Prisma.ComptesBancairesGetPayload<{ select: typeof compteFields }>;

export const CompteModel = {
    findByUser(userId: number): Promise<Compte[]> {
        return prisma.comptesBancaires.findMany({
            where: { reference_utilisateur: userId },
            select: compteFields,
            orderBy: { created_at: 'asc' },
        });
    },

    // Somme des soldes de tous les comptes du client (Decimal, 0 si aucun compte)
    async totalBalanceByUser(userId: number) {
        const { _sum } = await prisma.comptesBancaires.aggregate({
            where: { reference_utilisateur: userId },
            _sum: { balance: true },
        });
        return _sum.balance?.toFixed(2) ?? '0.00';
    },
};
