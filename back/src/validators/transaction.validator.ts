import type { z } from 'zod';
import { paginationSchema } from './common.validator.ts';

export const historyQuerySchema = paginationSchema;

export type HistoryQuery = z.infer<typeof historyQuerySchema>;
