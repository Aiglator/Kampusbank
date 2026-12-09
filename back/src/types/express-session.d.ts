import 'express-session';

declare module 'express-session' {
    interface SessionData {
        userId: number;
        admin: boolean;
        email: string; // pour le journal d'activité
    }
}
