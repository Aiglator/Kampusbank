import type { Request, Response } from 'express';
import { CompteModel } from '../models/compte.model.ts';
import { OperationModel } from '../models/operation.model.ts';
import type { DepositInput, TransferInput, WithdrawInput } from '../validators/operation.validator.ts';

// Chaque opération renvoie le compte du client mis à jour (nouveau solde)
export const OperationController = {
    async deposit(req: Request, res: Response) {
        const data = req.body as DepositInput;
        await OperationModel.deposit(req.session.userId!, data);

        res.status(201).json({ compte: await CompteModel.findByIdForUser(data.compte_id, req.session.userId!) });
    },

    async withdraw(req: Request, res: Response) {
        const data = req.body as WithdrawInput;
        await OperationModel.withdraw(req.session.userId!, data);

        res.status(201).json({ compte: await CompteModel.findByIdForUser(data.compte_id, req.session.userId!) });
    },

    async transfer(req: Request, res: Response) {
        const data = req.body as TransferInput;
        await OperationModel.transfer(req.session.userId!, data);

        res.status(201).json({ compte: await CompteModel.findByIdForUser(data.from_compte_id, req.session.userId!) });
    },
};
