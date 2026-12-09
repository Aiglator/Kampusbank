import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.ts';

type HttpLikeError = {
    status?: number;
    statusCode?: number;
    expose?: boolean;
    message?: string;
    details?: Record<string, unknown>; // HttpError des services
};

export const notFound = (_: Request, res: Response) => {
    res.status(404).json({ message: 'Route introuvable' });
};

// Express 5 transmet aussi ici les promesses rejetées des contrôleurs async
export const errorHandler = (err: unknown, _: Request, res: Response, _next: NextFunction) => {
    const { status, statusCode, expose, message, details } = (err ?? {}) as HttpLikeError;
    const code = status ?? statusCode ?? 500;

    if (code >= 500) {
        console.error(err);
    }

    // Les erreurs http-errors (CSRF, JSON mal formé...) ont un message affichable
    res.status(code).json({
        message: code < 500 && expose !== false && message ? message : 'Erreur interne du serveur',
        ...(code < 500 && details),
        ...(env.K_BACK_NODE_ENV === 'dev' && code >= 500 && { error: String(err) }),
    });
};
