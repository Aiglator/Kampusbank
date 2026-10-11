import type { Request, Response } from 'express';
import { StatsModel } from '../models/stats.model.ts';

export const StatsController = {
    async show(_: Request, res: Response) {
        res.json(await StatsModel.global());
    },
};
