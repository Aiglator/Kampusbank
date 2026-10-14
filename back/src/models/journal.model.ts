import type { Collection } from 'mongodb';
import { getMongo } from '../config/mongo.ts';

export type JournalEntry = {
    at: Date;
    type: string;               // ex. auth.login, operation.virement, admin.compte.statut
    user_id: number | null;     // utilisateur à l'origine de l'action (null si inconnu)
    email: string | null;
    admin: boolean;
    ip: string | null;
    details: Record<string, unknown>; // libre : montant, IBAN, compte visé…
};

let indexed = false;

// null si MongoDB n'est pas disponible
const collection = async (): Promise<Collection<JournalEntry> | null> => {
    const db = await getMongo();
    if (!db) return null;

    const journal = db.collection<JournalEntry>('journal');
    if (!indexed) {
        await journal.createIndexes([{ key: { at: -1 } }, { key: { type: 1, at: -1 } }]);
        indexed = true;
    }
    return journal;
};

export const JournalModel = {
    async insert(entry: JournalEntry): Promise<void> {
        await (await collection())?.insertOne(entry);
    },

    // null si MongoDB n'est pas disponible
    async list({ page, limit, type }: { page: number; limit: number; type?: string | undefined }) {
        const journal = await collection();
        if (!journal) return null;

        // Filtre par préfixe : "operation" renvoie operation.depot, operation.retrait…
        const filter = type ? { type: { $regex: `^${type.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}` } } : {};

        const [entries, total] = await Promise.all([
            journal.find(filter, { projection: { _id: 0 } }).sort({ at: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
            journal.countDocuments(filter),
        ]);

        return { entries, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
    },
};
