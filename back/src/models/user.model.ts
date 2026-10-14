import { prisma } from '../config/prisma.ts';
import type { Prisma } from '../generated/prisma/client.ts';

// Champs renvoyés au client : jamais le hash du mot de passe
export const publicFields = {
    id: true,
    lastname: true,
    firstname: true,
    email: true,
    phone: true,
    address: true,
    postal_code: true,
    city: true,
    birth_date: true,
    admin: true,
    created_at: true,
} satisfies Prisma.UserSelect;

export type PublicUser = Prisma.UserGetPayload<{ select: typeof publicFields }>;

export type NewUser = Omit<Prisma.UserCreateInput, 'admin' | 'comptes' | 'created_at' | 'updated_at'>;

export const UserModel = {
    findById(id: number): Promise<PublicUser | null> {
        return prisma.user.findUnique({ where: { id }, select: publicFields });
    },

    // Seule méthode qui renvoie le hash, réservée à la connexion
    findByEmailWithPassword(email: string) {
        return prisma.user.findUnique({ where: { email }, select: { ...publicFields, password: true } });
    },

    async emailExists(email: string): Promise<boolean> {
        return (await prisma.user.count({ where: { email } })) > 0;
    },

    create(data: NewUser): Promise<PublicUser> {
        return prisma.user.create({ data, select: publicFields });
    },

    async emailTakenByOther(email: string, id: number): Promise<boolean> {
        return (await prisma.user.count({ where: { email, id: { not: id } } })) > 0;
    },

    // Profil modifié par l'utilisateur lui-même : ni mot de passe ni rôle
    update(id: number, data: Partial<Omit<NewUser, 'password'>>): Promise<PublicUser> {
        return prisma.user.update({ where: { id }, data, select: publicFields });
    },
};
