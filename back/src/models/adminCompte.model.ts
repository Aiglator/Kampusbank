import { prisma } from '../config/prisma.ts';
import type { Prisma, StatutCompte } from '../generated/prisma/client.ts';
import type { AdminCompteListQuery } from '../validators/adminCompte.validator.ts';

// Vue administrateur : tous les comptes, avec leur titulaire
const compteFields = {
    id: true,
    iban: true,
    type: true,
    balance: true,
    statut: true,
    created_at: true,
    user: { select: { id: true, firstname: true, lastname: true, email: true } },
} satisfies Prisma.ComptesBancairesSelect;

type CompteRow = Prisma.ComptesBancairesGetPayload<{ select: typeof compteFields }>;

const serialize = ({ user, ...compte }: CompteRow) => ({ ...compte, balance: compte.balance.toFixed(2), owner: user });

// Chaque mot doit apparaître dans l'IBAN ou le nom, prénom, email du titulaire
const searchWhere = ({ search, statut }: Pick<AdminCompteListQuery, 'search' | 'statut'>): Prisma.ComptesBancairesWhereInput => ({
    ...(statut && { statut }),
    AND: (search?.split(/\s+/).filter(Boolean) ?? []).map((word) => ({
        OR: [
            { iban: { contains: word } },
            { user: { lastname: { contains: word } } },
            { user: { firstname: { contains: word } } },
            { user: { email: { contains: word } } },
        ],
    })),
});

export const AdminCompteModel = {
    async list({ page, limit, search, statut }: AdminCompteListQuery) {
        const where = searchWhere({ search, statut });

        const [rows, total] = await Promise.all([
            prisma.comptesBancaires.findMany({
                where,
                select: compteFields,
                orderBy: [{ user: { lastname: 'asc' } }, { created_at: 'asc' }, { id: 'asc' }],
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.comptesBancaires.count({ where }),
        ]);

        return {
            comptes: rows.map(serialize),
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        };
    },

    async findById(id: number) {
        const compte = await prisma.comptesBancaires.findUnique({ where: { id }, select: compteFields });
        return compte && serialize(compte);
    },

    // null si le compte n'existe pas
    async setStatut(id: number, statut: StatutCompte) {
        const { count } = await prisma.comptesBancaires.updateMany({ where: { id }, data: { statut } });
        return count > 0 ? this.findById(id) : null;
    },
};
