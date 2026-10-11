import { z } from 'zod';

export const historyQuerySchema = z.object({
    page: z.coerce.number('Page invalide').int('Page invalide').min(1, 'Page invalide').default(1),
    limit: z.coerce.number('Limite invalide').int('Limite invalide').min(1).max(100, '100 transactions maximum par page').default(20),
});

export type HistoryQuery = z.infer<typeof historyQuerySchema>;
