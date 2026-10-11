import { z } from 'zod';

export const paginationSchema = z.object({
    page: z.coerce.number('Page invalide').int('Page invalide').min(1, 'Page invalide').default(1),
    limit: z.coerce.number('Limite invalide').int('Limite invalide').min(1).max(100, '100 éléments maximum par page').default(20),
});

export const idParamSchema = z.object({
    id: z.coerce.number('Identifiant invalide').int('Identifiant invalide').positive('Identifiant invalide'),
});

export type Pagination = z.infer<typeof paginationSchema>;
export type IdParams = z.infer<typeof idParamSchema>;
