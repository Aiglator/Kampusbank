import { prisma } from '../config/prisma.ts';
import type { Prisma } from '../generated/prisma/client.ts';

const transactionFields = {
    id: true,
    type: true,
    amount: true,
    label: true,
    created_at: true,
    comptes_bancaires_sender: true,
    comptes_bancaires_receiver: true,
    // IBAN null si le compte a été supprimé depuis (historique conservé)
    sender: { select: { iban: true } },
    receiver: { select: { iban: true } },
} satisfies Prisma.TransactionsSelect;

type TransactionRow = Prisma.TransactionsGetPayload<{ select: typeof transactionFields }>;

// credit : argent reçu sur un compte du client, debit : argent sorti,
// interne : virement entre deux comptes du même client
export type Sens = 'credit' | 'debit' | 'interne';

const serialize = (transaction: TransactionRow, compteIds: Set<number>) => {
    const fromMine = transaction.comptes_bancaires_sender !== null && compteIds.has(transaction.comptes_bancaires_sender);
    const toMine = transaction.comptes_bancaires_receiver !== null && compteIds.has(transaction.comptes_bancaires_receiver);
    const sens: Sens = fromMine && toMine ? 'interne' : toMine ? 'credit' : 'debit';

    return {
        id: transaction.id,
        type: transaction.type,
        sens,
        amount: transaction.amount.toFixed(2),
        label: transaction.label,
        sender_iban: transaction.sender?.iban ?? null,
        receiver_iban: transaction.receiver?.iban ?? null,
        created_at: transaction.created_at,
    };
};

export type Transaction = ReturnType<typeof serialize>;

export type Pagination = { page: number; limit: number };

export const TransactionModel = {
    // Transactions où l'un des comptes donnés est émetteur ou destinataire, les plus récentes d'abord.
    // `sensFor` : comptes servant à calculer le sens (tous les comptes du client, ou un seul compte)
    async findByComptes(compteIds: number[], { page, limit }: Pagination, sensFor: number[] = compteIds) {
        const where: Prisma.TransactionsWhereInput = {
            OR: [
                { comptes_bancaires_sender: { in: compteIds } },
                { comptes_bancaires_receiver: { in: compteIds } },
            ],
        };

        const [rows, total] = await Promise.all([
            prisma.transactions.findMany({
                where,
                select: transactionFields,
                orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.transactions.count({ where }),
        ]);

        const owned = new Set(sensFor);

        return {
            transactions: rows.map((row) => serialize(row, owned)),
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        };
    },
};
