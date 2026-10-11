import { rateLimit } from 'express-rate-limit';

// 10 tentatives de connexion par IP toutes les 15 minutes
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Trop de tentatives de connexion, réessayez dans 15 minutes' },
});
