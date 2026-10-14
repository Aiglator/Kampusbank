import { prisma } from '../config/prisma.ts';
import type { Prisma } from '../generated/prisma/client.ts';
import { HttpError } from '../utils/httpError.ts';
import type { DepositInput, TransferInput, WithdrawInput } from '../validators/operation.validator.ts';

type Tx = Prisma.TransactionClient;

// Les soldes sont modifiés par des UPDATE conditionnels (compte actif, solde suffisant) :
// la vérification et l'écriture sont atomiques, deux retraits simultanés ne peuvent pas
// rendre un solde négatif. Si rien n'est modifié, on relit le compte pour donner la raison.
const explainFailure = async (tx: Tx, id: number, userId: number, amount?: string): Promise<never> => {
    const compte = await tx.comptesBancaires.findFirst({ where: { id, reference_utilisateur: userId } });

    if (!compte) throw new HttpError(404, 'Compte introuvable');
    if (compte.statut === 'bloque') throw new HttpError(403, 'Ce compte est bloqué : aucune opération n\'est possible');
    if (amount && compte.balance.lessThan(amount)) {
        throw new HttpError(409, `Solde insuffisant : ${compte.balance.toFixed(2)} € disponibles`);
    }
    throw new HttpError(409, 'Opération impossible');
};

const debit = async (tx: Tx, id: number, userId: number, amount: string) => {
    const { count } = await tx.comptesBancaires.updateMany({
        where: { id, reference_utilisateur: userId, statut: 'actif', balance: { gte: amount } },
        data: { balance: { decrement: amount } },
    });
    if (!count) await explainFailure(tx, id, userId, amount);
};

export const OperationModel = {
    deposit(userId: number, { compte_id, amount, label }: DepositInput) {
        return prisma.$transaction(async (tx) => {
            const { count } = await tx.comptesBancaires.updateMany({
                where: { id: compte_id, reference_utilisateur: userId, statut: 'actif' },
                data: { balance: { increment: amount } },
            });
            if (!count) await explainFailure(tx, compte_id, userId);

            await tx.transactions.create({
                data: { type: 'depot', amount, label: label ?? null, comptes_bancaires_receiver: compte_id },
            });
        });
    },

    withdraw(userId: number, { compte_id, amount, label }: WithdrawInput) {
        return prisma.$transaction(async (tx) => {
            await debit(tx, compte_id, userId, amount);

            await tx.transactions.create({
                data: { type: 'retrait', amount, label: label ?? null, comptes_bancaires_sender: compte_id },
            });
        });
    },

    transfer(userId: number, { from_compte_id, to_compte_id, to_iban, amount, label }: TransferInput) {
        return prisma.$transaction(async (tx) => {
            // Virement interne : le destinataire doit appartenir au client ; par IBAN : n'importe quel client
            const receiver = to_compte_id !== undefined
                ? await tx.comptesBancaires.findFirst({ where: { id: to_compte_id, reference_utilisateur: userId } })
                : await tx.comptesBancaires.findUnique({ where: { iban: to_iban! } });

            if (!receiver) throw new HttpError(404, 'Compte destinataire introuvable');
            if (receiver.id === from_compte_id) {
                throw new HttpError(400, 'Le compte destinataire doit être différent du compte débité');
            }
            if (receiver.statut === 'bloque') throw new HttpError(403, 'Le compte destinataire est bloqué');

            await debit(tx, from_compte_id, userId, amount);

            await tx.comptesBancaires.update({
                where: { id: receiver.id },
                data: { balance: { increment: amount } },
            });

            await tx.transactions.create({
                data: {
                    type: 'virement',
                    amount,
                    label: label ?? null,
                    comptes_bancaires_sender: from_compte_id,
                    comptes_bancaires_receiver: receiver.id,
                },
            });
        });
    },
};
