import type { NextFunction, Request, Response } from 'express';

export const isAuthenticated = (req: Request, res: Response, next: NextFunction) => {
    if (!req.session.userId) {
        res.status(401).json({ message: 'Authentification requise' });
        return;
    }
    next();
};

export const isAdmin = (req: Request, res: Response, next: NextFunction) => {
    if (!req.session.userId) {
        res.status(401).json({ message: 'Authentification requise' });
        return;
    }
    if (!req.session.admin) {
        res.status(403).json({ message: 'Accès réservé aux administrateurs' });
        return;
    }
    next();
};
