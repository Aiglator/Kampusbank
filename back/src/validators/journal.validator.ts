import { z } from 'zod';
import { paginationSchema } from './common.validator.ts';

export const journalQuerySchema = paginationSchema.extend({
    type: z.enum(['auth', 'compte', 'operation', 'admin'], 'Type invalide (auth, compte, operation ou admin)').optional(),
});

export type JournalQuery = z.infer<typeof journalQuerySchema>;
