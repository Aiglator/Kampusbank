import { prisma } from '../config/prisma.ts';
import { Prisma, type TypeCompte } from '../generated/prisma/client.ts';
import { generateIban } from '../services/iban.service.ts';

const compteFields = {
    id: true,
    iban: true,
    type: true,
    balance: true,
    statut: true,
    created_at: true,
} satisfies Prisma.ComptesBancairesSelect;

type CompteRow = Prisma.ComptesBancairesGetPayload<{ select: typeof compteFields }>;

// Les montants Decimal sont renvoyés en chaîne ("1250.50") pour ne rien perdre en précision
const serialize = (compte: CompteRow) => ({ ...compte, balance: compte.balance.toFixed(2) });

export type Compte = ReturnType<typeof serialize>;

const IBAN_MAX_ATTEMPTS = 5;

// Un compte fermé est conservé en base mais n'apparaît plus côté client
const notClosed = { statut: { not: 'ferme' } } satisfies Prisma.ComptesBancairesWhereInput;

export const CompteModel = {
    async findByUser(userId: number): Promise<Compte[]> {
        const comptes = await prisma.comptesBancaires.findMany({
            where: { reference_utilisateur: userId, ...notClosed },
            select: compteFields,
            orderBy: { created_at: 'asc' },
        });
        return comptes.map(serialize);
    },

    // Vue administrateur : comptes fermés inclus
    async findAllByUser(userId: number): Promise<Compte[]> {
        const comptes = await prisma.comptesBancaires.findMany({
            where: { reference_utilisateur: userId },
            select: compteFields,
            orderBy: { created_at: 'asc' },
        });
        return comptes.map(serialize);
    },

    // Comptes fermés inclus : leurs opérations restent dans l'historique du client
    async idsByUser(userId: number): Promise<number[]> {
        const comptes = await prisma.comptesBancaires.findMany({
            where: { reference_utilisateur: userId },
            select: { id: true },
        });
        return comptes.map((compte) => compte.id);
    },

    // Filtre aussi sur le propriétaire : un client ne voit jamais le compte d'un autre
    async findByIdForUser(id: number, userId: number): Promise<Compte | null> {
        const compte = await prisma.comptesBancaires.findFirst({
            where: { id, reference_utilisateur: userId, ...notClosed },
            select: compteFields,
        });
        return compte && serialize(compte);
    },

    // Somme des soldes de tous les comptes du client (0 si aucun compte)
    async totalBalanceByUser(userId: number) {
        const { _sum } = await prisma.comptesBancaires.aggregate({
            where: { reference_utilisateur: userId },
            _sum: { balance: true },
        });
        return _sum.balance?.toFixed(2) ?? '0.00';
    },

    // IBAN aléatoire : on réessaie dans le cas (très rare) où il existe déjà
    async create(userId: number, type: TypeCompte): Promise<Compte> {
        for (let attempt = 1; ; attempt++) {
            try {
                const compte = await prisma.comptesBancaires.create({
                    data: { reference_utilisateur: userId, type, iban: generateIban() },
                    select: compteFields,
                });
                return serialize(compte);
            } catch (err) {
                const ibanTaken = err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
                if (!ibanTaken || attempt >= IBAN_MAX_ATTEMPTS) throw err;
            }
        }
    },

    // Vérification et fermeture en une seule requête : le solde ne peut pas
    // changer entre les deux (ex. virement reçu au même moment).
    // Le compte reste en base avec son historique.
    async closeIfEmpty(id: number, userId: number): Promise<boolean> {
        const { count } = await prisma.comptesBancaires.updateMany({
            where: { id, reference_utilisateur: userId, balance: 0, statut: 'actif' },
            data: { statut: 'ferme' },
        });
        return count > 0;
    },
};
