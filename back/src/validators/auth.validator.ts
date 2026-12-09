import { z } from 'zod';

const email = z.string().trim().toLowerCase().pipe(z.email('Email invalide').max(254));

export const registerSchema = z.object({
    lastname: z.string().trim().min(1, 'Nom requis').max(100),
    firstname: z.string().trim().min(1, 'Prénom requis').max(100),
    email,
    phone: z.string().trim().regex(/^\d{10}$/, 'Le téléphone doit contenir 10 chiffres'),
    address: z.string().trim().min(1, 'Adresse requise').max(255),
    postal_code: z.string().trim().regex(/^\d{5}$/, 'Code postal invalide'),
    city: z.string().trim().min(1, 'Ville requise').max(100),
    birth_date: z.iso.date('Date de naissance invalide (AAAA-MM-JJ)')
        .transform((value) => new Date(value))
        .refine((date) => date < new Date(), 'La date de naissance doit être dans le passé'),
    password: z.string()
        .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
        .max(72, 'Le mot de passe ne peut pas dépasser 72 caractères') // limite bcrypt
        .regex(/[A-Z]/, 'Le mot de passe doit contenir au moins une majuscule')
        .regex(/\d/, 'Le mot de passe doit contenir au moins un chiffre'),
});

export const loginSchema = z.object({
    email,
    password: z.string().min(1, 'Mot de passe requis'),
});

// Modification de son profil : mêmes règles qu'à l'inscription, champs partiels, sans mot de passe
export const updateProfileSchema = registerSchema
    .omit({ password: true })
    .partial()
    .refine((data) => Object.keys(data).length > 0, 'Aucun champ à modifier');

export type RegisterInput = z.infer<typeof registerSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
