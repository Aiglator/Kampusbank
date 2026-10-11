import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

// Valide req.body, req.params ou req.query avec un schéma zod ; les champs inconnus (ex. admin) sont retirés
export const validate = (schema: z.ZodType, source: 'body' | 'params' | 'query' = 'body') =>
    (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req[source] ?? {});

        if (!result.success) {
            const { formErrors, fieldErrors } = z.flattenError(result.error);

            // formErrors : erreurs sur l'objet entier (ex. « Aucun champ à modifier »)
            res.status(400).json({
                message: formErrors[0] ?? 'Données invalides',
                errors: fieldErrors,
            });
            return;
        }

        // Express 5 : req.query est un getter, on le redéfinit au lieu de l'assigner
        Object.defineProperty(req, source, { value: result.data, writable: true, enumerable: true, configurable: true });
        next();
    };
