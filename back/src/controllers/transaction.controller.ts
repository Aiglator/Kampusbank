import type { Request, Response } from 'express';
import { TransactionService } from '../services/transaction.service.ts';
import type { CompteIdParams } from '../validators/compte.validator.ts';
import type { HistoryQuery } from '../validators/transaction.validator.ts';

export const TransactionController = {
    async listForUser(req: Request, res: Response) {
        res.json(await TransactionService.historyForUser(req.session.userId!, req.query as unknown as HistoryQuery));
    },

    async listForCompte(req: Request, res: Response) {
        const { id } = req.params as unknown as CompteIdParams;
        res.json(await TransactionService.historyForCompte(id, req.session.userId!, req.query as unknown as HistoryQuery));
    },
};
