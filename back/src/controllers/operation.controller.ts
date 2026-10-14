import type { Request, Response } from 'express';
import { OperationService } from '../services/operation.service.ts';
import type { DepositInput, TransferInput, WithdrawInput } from '../validators/operation.validator.ts';

// Chaque opération renvoie le compte du client mis à jour (nouveau solde)
export const OperationController = {
    async deposit(req: Request, res: Response) {
        res.status(201).json({ compte: await OperationService.deposit(req.session.userId!, req.body as DepositInput) });
    },

    async withdraw(req: Request, res: Response) {
        res.status(201).json({ compte: await OperationService.withdraw(req.session.userId!, req.body as WithdrawInput) });
    },

    async transfer(req: Request, res: Response) {
        res.status(201).json({ compte: await OperationService.transfer(req.session.userId!, req.body as TransferInput) });
    },
};
