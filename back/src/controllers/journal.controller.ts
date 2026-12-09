import type { Request, Response } from 'express';
import { JournalService } from '../services/journal.service.ts';
import type { JournalQuery } from '../validators/journal.validator.ts';

export const JournalController = {
    async list(req: Request, res: Response) {
        res.json(await JournalService.list(req.query as unknown as JournalQuery));
    },
};
