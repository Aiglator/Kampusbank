// Erreur métier avec un code HTTP : levée dans un modèle, affichée telle quelle par errorHandler
export class HttpError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}
