import { prisma } from '../config/prisma.ts';
import type { Prisma } from '../generated/prisma/client.ts';
import { publicFields, type PublicUser } from './user.model.ts';
import type { Pagination } from '../validators/common.validator.ts';
import type { UpdateClientInput } from '../validators/client.validator.ts';

// Vue administrateur : un « client » est un utilisateur non admin.
// Les comptes admin ne sont ni listés, ni modifiables, ni supprimables ici.
const isClient = { admin: false } satisfies Prisma.UserWhereInput;

// Chaque mot doit apparaître dans le nom, le prénom, l'email ou l'IBAN d'un de ses comptes
// (la collation MySQL rend la recherche insensible à la casse)
const searchWhere = (search?: string): Prisma.UserWhereInput => {
    const words = search?.split(/\s+/).filter(Boolean) ?? [];

    return {
        ...isClient,
        AND: words.map((word) => ({
            OR: [
                { lastname: { contains: word } },
                { firstname: { contains: word } },
                { email: { contains: word } },
                { comptes: { some: { iban: { contains: word } } } },
            ],
        })),
    };
};

export const ClientModel = {
    async list({ page, limit, search }: Pagination & { search?: string | undefined }) {
        const where = searchWhere(search);

        const [rows, total] = await Promise.all([
            prisma.user.findMany({
                where,
                select: { ...publicFields, _count: { select: { comptes: { where: { statut: { not: 'ferme' } } } } } },
                orderBy: [{ lastname: 'asc' }, { firstname: 'asc' }, { id: 'asc' }],
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.user.count({ where }),
        ]);

        return {
            clients: rows.map(({ _count, ...client }) => ({ ...client, nb_comptes: _count.comptes })),
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        };
    },

    findById(id: number): Promise<PublicUser | null> {
        return prisma.user.findFirst({ where: { id, ...isClient }, select: publicFields });
    },

    async emailTakenByOther(email: string, id: number): Promise<boolean> {
        return (await prisma.user.count({ where: { email, id: { not: id } } })) > 0;
    },

    update(id: number, data: UpdateClientInput): Promise<PublicUser> {
        return prisma.user.update({ where: { id, ...isClient }, data, select: publicFields });
    },

    // Un client n'est jamais supprimé : ses données, comptes et transactions sont conservés
    async suspend(id: number): Promise<boolean> {
        const { count } = await prisma.user.updateMany({
            where: { id, ...isClient, suspended_at: null },
            data: { suspended_at: new Date() },
        });
        return count > 0;
    },

    async reactivate(id: number): Promise<boolean> {
        const { count } = await prisma.user.updateMany({
            where: { id, ...isClient, suspended_at: { not: null } },
            data: { suspended_at: null },
        });
        return count > 0;
    },
};
