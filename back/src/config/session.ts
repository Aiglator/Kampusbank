import session from 'express-session';
import MySQLStoreFactory from 'express-mysql-session';
import { env } from './env.ts';

const MySQLStore = MySQLStoreFactory(session);
const dbUrl = new URL(env.K_BACK_DATABASE_URL);

// Table `sessions` créée par la migration Prisma (voir schema.prisma)
const store = new MySQLStore({
    host: dbUrl.hostname,
    port: Number(dbUrl.port) || 3306,
    user: decodeURIComponent(dbUrl.username),
    password: decodeURIComponent(dbUrl.password),
    database: dbUrl.pathname.slice(1),
    createDatabaseTable: false,
});

export const sessionMiddleware = session({
    name: 'kampusbank.sid',
    secret: env.K_BACK_SESSION_SECRET,
    store,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: env.K_BACK_NODE_ENV === 'prod',
        maxAge: 2 * 60 * 60 * 1000, // 2 h
    },
});
