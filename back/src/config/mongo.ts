import { MongoClient, type Db } from 'mongodb';
import { env } from './env.ts';

// MongoDB (NoSQL) stocke le journal d'activité : des événements sans schéma fixe,
// ajoutés en continu et jamais modifiés. Les données bancaires restent dans MySQL.
// Si Mongo est absent ou injoignable, getMongo() renvoie null et l'application continue.

let db: Promise<Db | null> | null = null;

export const getMongo = (): Promise<Db | null> => {
    if (!env.K_BACK_MONGO_URL) return Promise.resolve(null);

    db ??= new MongoClient(env.K_BACK_MONGO_URL, { serverSelectionTimeoutMS: 2000 })
        .connect()
        .then((client) => client.db())
        .catch((err) => {
            console.warn(`Journal MongoDB désactivé : ${err.message}`);
            db = null; // nouvel essai au prochain événement
            return null;
        });

    return db;
};
