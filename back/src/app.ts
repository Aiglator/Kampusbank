import express, { type Express } from 'express';
import { z } from 'zod';
import dotenv from 'dotenv';
import {PrismaMariaDb} from "@prisma/adapter-mariadb";
import { PrismaClient } from './generated/client.ts';
import { createRoutes } from "./routes/routes.ts";
import { createServices } from "./services/services.ts";

dotenv.config({ path: '.env' });

const env = z.object({
    K_BACK_NODE_ENV: z.enum(['dev', 'prod']).default('dev'),
    K_BACK_PORT: z.coerce.number().int().positive().default(3000),
    K_BACK_DATABASE_URL: z.url(),
}).parse(process.env); // crash when something missing

const pool = new PrismaMariaDb(env.K_BACK_DATABASE_URL)
const prisma = new PrismaClient({ adapter: pool })

const app: Express = express();

if (env.K_BACK_NODE_ENV === "dev")
{
    const { default: swaggerUi } = await import('swagger-ui-express');
    const { default: swaggerJsdoc } = await import('swagger-jsdoc');

    const options = {
        definition: {
            openapi: '3.0.0',
            info: {
                title: 'Kampusbank API',
                version: '1.0.0',
            },
        },
        apis: ['./src/routes*.ts'],
    };

    const swaggerSpec = swaggerJsdoc(options);

    app.use('/swagger', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

const services = createServices(prisma)

app.use('/api', createRoutes(services));

app.listen(env.K_BACK_PORT);
