import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

// Valide req.body avec un schéma zod ; les champs inconnus (ex. admin) sont retirés
export const validate = (schema: z.ZodType) => (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
        res.status(400).json({
            message: 'Données invalides',
            errors: z.flattenError(result.error).fieldErrors,
        });
        return;
    }

    req.body = result.data;
    next();
};
