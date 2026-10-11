import type { Request } from 'express';

// Versions promesse des méthodes callback d'express-session

export const regenerateSession = (req: Request) =>
    new Promise<void>((resolve, reject) => req.session.regenerate((err) => (err ? reject(err) : resolve())));

export const destroySession = (req: Request) =>
    new Promise<void>((resolve, reject) => req.session.destroy((err) => (err ? reject(err) : resolve())));
