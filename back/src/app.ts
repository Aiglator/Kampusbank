import express, { type Express, type Request, type Response } from 'express';
import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config({ path: 'env' });

const env = z.object({
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.url(),
    NODE_ENV: z.enum(['development', 'production']).default('development'),
}).parse(process.env); // crash when something missing

const app: Express = express();

app.get('/', (req: Request, res: Response) => {
    res.send('Hello World!');
});

app.listen(env.PORT);