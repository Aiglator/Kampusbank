import { CompteModel, type Compte } from '../models/compte.model.ts';
import { OperationModel, type Tx } from '../models/operation.model.ts';
import { HttpError, notFound } from '../utils/httpError.ts';
import type { DepositInput, TransferInput, WithdrawInput } from '../validators/operation.validator.ts';

// Règles de gestion des opérations (montant minimum 1 €, 2 décimales et plafond de
// retrait 1 000 € sont déjà garantis par les validateurs zod) :
//  - un compte bloqué ne peut ni émettre ni recevoir
//  - le solde ne peut jamais devenir négatif
//  - tout se fait dans une transaction SQL : en cas d'erreur, rien n'est écrit

// Le débit / crédit a échoué : on relit le compte pour donner la raison
const explainFailure = async (tx: Tx, id: number, userId: number, amount?: string): Promise<never> => {
    const compte = await OperationModel.findForUser(tx, id, userId);

    if (!compte || compte.statut === 'ferme') throw notFound('Compte');
    if (compte.statut === 'bloque') throw new HttpError(403, 'Ce compte est bloqué : aucune opération n\'est possible');
    if (amount && compte.balance.lessThan(amount)) {
        throw new HttpError(409, `Solde insuffisant : ${compte.balance.toFixed(2)} € disponibles`);
    }
    throw new HttpError(409, 'Opération impossible');
};

// Renvoie le compte du client après l'opération (nouveau solde)
const updatedCompte = async (id: number, userId: number) => (await CompteModel.findByIdForUser(id, userId)) as Compte;

export const OperationService = {
    async deposit(userId: number, { compte_id, amount, label }: DepositInput) {
        await OperationModel.run(async (tx) => {
            if (!(await OperationModel.credit(tx, compte_id, userId, amount))) await explainFailure(tx, compte_id, userId);

            await OperationModel.record(tx, { type: 'depot', amount, label: label ?? null, comptes_bancaires_receiver: compte_id });
        });
        return updatedCompte(compte_id, userId);
    },

    async withdraw(userId: number, { compte_id, amount, label }: WithdrawInput) {
        await OperationModel.run(async (tx) => {
            if (!(await OperationModel.debit(tx, compte_id, userId, amount))) await explainFailure(tx, compte_id, userId, amount);

            await OperationModel.record(tx, { type: 'retrait', amount, label: label ?? null, comptes_bancaires_sender: compte_id });
        });
        return updatedCompte(compte_id, userId);
    },

    // Virement interne (to_compte_id, compte du client) ou vers un autre client (to_iban)
    async transfer(userId: number, { from_compte_id, to_compte_id, to_iban, amount, label }: TransferInput) {
        await OperationModel.run(async (tx) => {
            const receiver = to_compte_id !== undefined
                ? await OperationModel.findForUser(tx, to_compte_id, userId)
                : await OperationModel.findByIban(tx, to_iban!);

            if (!receiver || receiver.statut === 'ferme') throw notFound('Compte destinataire');
            if (receiver.id === from_compte_id) {
                throw new HttpError(400, 'Le compte destinataire doit être différent du compte débité');
            }
            if (receiver.statut === 'bloque' || receiver.user.suspended_at) {
                throw new HttpError(403, 'Le compte destinataire est bloqué');
            }

            if (!(await OperationModel.debit(tx, from_compte_id, userId, amount))) {
                await explainFailure(tx, from_compte_id, userId, amount);
            }
            // Destinataire relu juste avant : s'il vient d'être bloqué, on annule tout
            if (!(await OperationModel.credit(tx, receiver.id, null, amount))) {
                throw new HttpError(403, 'Le compte destinataire est bloqué');
            }

            await OperationModel.record(tx, {
                type: 'virement',
                amount,
                label: label ?? null,
                comptes_bancaires_sender: from_compte_id,
                comptes_bancaires_receiver: receiver.id,
            });
        });
        return updatedCompte(from_compte_id, userId);
    },
};
