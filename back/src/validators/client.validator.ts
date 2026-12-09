import { z } from 'zod';
import { registerSchema } from './auth.validator.ts';
import { paginationSchema } from './common.validator.ts';

// Recherche sur nom, prénom, email ou IBAN ; plusieurs mots possibles ("sophie martin")
export const clientListQuerySchema = paginationSchema.extend({
    search: z.string().trim().max(100, 'Recherche trop longue').optional(),
});

// Mêmes règles qu'à l'inscription ; l'admin ne touche ni au mot de passe ni au rôle
export const updateClientSchema = registerSchema
    .omit({ password: true })
    .partial()
    .refine((data) => Object.keys(data).length > 0, 'Aucun champ à modifier');

export const suspendClientSchema = z.object({
    confirm: z.boolean().optional(),
});

export type ClientListQuery = z.infer<typeof clientListQuerySchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
export type SuspendClientInput = z.infer<typeof suspendClientSchema>;
