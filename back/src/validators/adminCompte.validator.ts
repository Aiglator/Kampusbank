import { z } from 'zod';
import { paginationSchema } from './common.validator.ts';

const statut = z.enum(['actif', 'bloque'], 'Statut invalide (actif ou bloque)');

// Recherche sur l'IBAN ou le nom, prénom, email du titulaire ; filtre optionnel sur le statut
export const adminCompteListQuerySchema = paginationSchema.extend({
    search: z.string().trim().max(100, 'Recherche trop longue').optional(),
    statut: z.enum(['actif', 'bloque', 'ferme'], 'Statut invalide (actif, bloque ou ferme)').optional(),
});

export const updateStatutSchema = z.object({ statut });

export type AdminCompteListQuery = z.infer<typeof adminCompteListQuerySchema>;
export type UpdateStatutInput = z.infer<typeof updateStatutSchema>;
