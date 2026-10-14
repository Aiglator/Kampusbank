// Erreur métier levée par un service : errorHandler renvoie le code HTTP,
// le message et les détails éventuels (ex. { errors: { email: [...] } })
export class HttpError extends Error {
    status: number;
    details: Record<string, unknown> | undefined;

    constructor(status: number, message: string, details?: Record<string, unknown>) {
        super(message);
        this.status = status;
        this.details = details;
    }
}

export const notFound = (what: string) => new HttpError(404, `${what} introuvable`);

export const emailTaken = () =>
    new HttpError(409, 'Un compte existe déjà avec cet email', { errors: { email: ['Email déjà utilisé'] } });
