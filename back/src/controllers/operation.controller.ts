import type { Request, Response } from 'express';
import { JournalService } from '../services/journal.service.ts';
import { OperationService } from '../services/operation.service.ts';
import type { DepositInput, TransferInput, WithdrawInput } from '../validators/operation.validator.ts';

// Chaque opération renvoie le compte du client mis à jour (nouveau solde)
export const OperationController = {
    async deposit(req: Request, res: Response) {
        const data = req.body as DepositInput;
        const compte = await OperationService.deposit(req.session.userId!, data);
        JournalService.log(req, 'operation.depot', { amount: data.amount, iban: compte.iban });
        res.status(201).json({ compte });
    },

    async withdraw(req: Request, res: Response) {
        const data = req.body as WithdrawInput;
        const compte = await OperationService.withdraw(req.session.userId!, data);
        JournalService.log(req, 'operation.retrait', { amount: data.amount, iban: compte.iban });
        res.status(201).json({ compte });
    },

    async transfer(req: Request, res: Response) {
        const data = req.body as TransferInput;
        const compte = await OperationService.transfer(req.session.userId!, data);
        JournalService.log(req, 'operation.virement', {
            amount: data.amount,
            from: compte.iban,
            to: data.to_iban ?? `compte ${data.to_compte_id}`,
        });
        res.status(201).json({ compte });
    },
};
