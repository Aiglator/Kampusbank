import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.ts';
import { sessionMiddleware } from './config/session.ts';
import { csrfSynchronisedProtection } from './middlewares/csrf.middleware.ts';
import { errorHandler, notFound } from './middlewares/error.middleware.ts';
import apiRoutes from './routes/index.ts';

export const app: Express = express();

if (env.K_BACK_NODE_ENV === 'prod') {
    app.set('trust proxy', 1); // cookie secure derrière un reverse proxy
}

app.use(helmet());
app.use(express.json({ limit: '10kb' }));

if (env.K_BACK_NODE_ENV === 'dev')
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
            components: {
                securitySchemes: {
                    csrf: { type: 'apiKey', in: 'header', name: 'x-csrf-token' },
                },
            },
        },
        apis: ['./src/routes/*.ts'],
    };

    const swaggerSpec = swaggerJsdoc(options);

    app.use('/swagger', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

app.use('/api', sessionMiddleware, csrfSynchronisedProtection, apiRoutes);

app.use(notFound);
app.use(errorHandler);
