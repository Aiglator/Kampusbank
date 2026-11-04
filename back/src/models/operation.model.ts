import { prisma } from '../config/prisma.ts';
import type { Prisma } from '../generated/prisma/client.ts';

export type Tx = Prisma.TransactionClient;

const owner = { user: { select: { suspended_at: true } } } satisfies Prisma.ComptesBancairesInclude;

// Accès aux données des opérations ; les règles métier sont dans OperationService.
// Chaque fonction reçoit le client de transaction pour que l'opération soit atomique.
export const OperationModel = {
    run<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
        return prisma.$transaction(fn);
    },

    findForUser(tx: Tx, id: number, userId: number) {
        return tx.comptesBancaires.findFirst({ where: { id, reference_utilisateur: userId }, include: owner });
    },

    findByIban(tx: Tx, iban: string) {
        return tx.comptesBancaires.findUnique({ where: { iban }, include: owner });
    },

    // UPDATE conditionnel : vérification et écriture en une seule requête.
    // Renvoie false si le compte n'est pas au client, est bloqué, ou (débit) si le solde est insuffisant.
    async credit(tx: Tx, id: number, userId: number | null, amount: string): Promise<boolean> {
        const { count } = await tx.comptesBancaires.updateMany({
            where: { id, statut: 'actif', ...(userId !== null && { reference_utilisateur: userId }) },
            data: { balance: { increment: amount } },
        });
        return count > 0;
    },

    async debit(tx: Tx, id: number, userId: number, amount: string): Promise<boolean> {
        const { count } = await tx.comptesBancaires.updateMany({
            where: { id, reference_utilisateur: userId, statut: 'actif', balance: { gte: amount } },
            data: { balance: { decrement: amount } },
        });
        return count > 0;
    },

    record(tx: Tx, data: Prisma.TransactionsUncheckedCreateInput) {
        return tx.transactions.create({ data });
    },
};
