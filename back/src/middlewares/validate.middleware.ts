import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

// Valide req.body (ou req.params) avec un schéma zod ; les champs inconnus (ex. admin) sont retirés
export const validate = (schema: z.ZodType, source: 'body' | 'params' = 'body') =>
    (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req[source] ?? {});

        if (!result.success) {
            res.status(400).json({
                message: 'Données invalides',
                errors: z.flattenError(result.error).fieldErrors,
            });
            return;
        }

        req[source] = result.data as never;
        next();
    };
