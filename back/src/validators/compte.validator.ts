import { z } from 'zod';

export const createCompteSchema = z.object({
    type: z.enum(['courant', 'livret_a', 'pel'], 'Type de compte invalide (courant, livret_a ou pel)'),
});

export const compteIdSchema = z.object({
    id: z.coerce.number('Identifiant de compte invalide').int('Identifiant de compte invalide').positive('Identifiant de compte invalide'),
});

export type CreateCompteInput = z.infer<typeof createCompteSchema>;
export type CompteIdParams = z.infer<typeof compteIdSchema>;
