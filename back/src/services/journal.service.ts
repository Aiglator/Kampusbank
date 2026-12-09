import type { Request } from 'express';
import { JournalModel } from '../models/journal.model.ts';

type Actor = { id: number; email: string; admin: boolean };

export const JournalService = {
    // Enregistre un événement sans jamais bloquer ni faire échouer la requête :
    // une panne de MongoDB ne doit pas empêcher un virement.
    log(req: Request, type: string, details: Record<string, unknown> = {}, actor?: Actor) {
        JournalModel.insert({
            at: new Date(),
            type,
            user_id: actor?.id ?? req.session?.userId ?? null,
            email: actor?.email ?? req.session?.email ?? null,
            admin: actor?.admin ?? req.session?.admin ?? false,
            ip: req.ip ?? null,
            details,
        }).catch((err) => console.warn(`Journal : événement ${type} non enregistré (${err.message})`));
    },

    // { enabled: false } si MongoDB n'est pas disponible
    async list(query: { page: number; limit: number; type?: string | undefined }) {
        const result = await JournalModel.list(query);
        return result
            ? { enabled: true, ...result }
            : { enabled: false, entries: [], pagination: { page: query.page, limit: query.limit, total: 0, pages: 0 } };
    },
};
