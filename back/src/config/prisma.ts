import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../generated/prisma/client.ts';
import { env } from './env.ts';

// Le driver mariadb attend le schéma mariadb:// (compatible MySQL)
const adapter = new PrismaMariaDb(env.K_BACK_DATABASE_URL.replace(/^mysql:/, 'mariadb:'));

export const prisma = new PrismaClient({ adapter });
