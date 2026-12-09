import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: '.env' });

export const env = z.object({
    K_BACK_NODE_ENV: z.enum(['dev', 'prod']).default('dev'),
    K_BACK_PORT: z.coerce.number().int().positive().default(3000),
    K_BACK_DATABASE_URL: z.url(),
    K_BACK_SESSION_SECRET: z.string().min(32),
    // Journal d'activité (MongoDB) : facultatif, l'application fonctionne sans
    K_BACK_MONGO_URL: z.url().optional(),
}).parse(process.env); // plante au démarrage si une variable manque
