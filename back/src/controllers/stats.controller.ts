import type { Request, Response } from 'express';
import { StatsService } from '../services/stats.service.ts';

export const StatsController = {
    async show(_: Request, res: Response) {
        res.json(await StatsService.global());
    },
};
