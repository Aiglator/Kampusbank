// Crée les tables (database.sql) puis insère les données de test (prisma/seed.sql)
// UNIQUEMENT si la base est vide : un redémarrage ne touche jamais aux données existantes.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire('/app/back/package.json');
const mariadb = require('mariadb');

const url = new URL(process.env.K_BACK_DATABASE_URL);
const config = {
    host: url.hostname,
    port: Number(url.port) || 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    multipleStatements: true,
    allowPublicKeyRetrieval: true,
};

// La base démarre parfois après l'application : on attend jusqu'à 2 minutes
let conn;
for (let attempt = 1; !conn; attempt++) {
    try {
        conn = await mariadb.createConnection(config);
    } catch (err) {
        if (attempt >= 60) throw err;
        console.log(`Base pas encore prête (${err.code ?? err.message}), nouvel essai…`);
        await new Promise((resolve) => setTimeout(resolve, 2000));
    }
}

try {
    const tables = await conn.query("SHOW TABLES LIKE 'users'");
    if (tables.length) {
        console.log('Base déjà initialisée : aucune modification.');
    } else {
        // La base est fournie par l'hébergeur : on retire la création de base et le USE
        const schema = readFileSync('/app/database.sql', 'utf8')
            .replace(/CREATE DATABASE[\s\S]*?;/i, '')
            .replace(/^USE\s+\S+;$/im, '');
        await conn.query(schema);
        await conn.query(readFileSync('/app/prisma/seed.sql', 'utf8'));
        console.log('Base créée et données de test insérées.');
    }
} finally {
    await conn.end();
}
