import { z } from "zod";

export const RegisterSchema = z.object({
    lastname: z.string().trim().min(1).max(100),
    firstname: z.string().trim().min(1).max(100),
    email: z.email().trim().toLowerCase().max(254),
    phone: z.string().regex(/^\d{10}$/, "10 chiffres attendus"),
    address: z.string().trim().min(1).max(255),
    postal_code: z.string().trim().min(1).max(10),
    city: z.string().trim().min(1).max(100),
    birth_date: z.coerce.date().max(new Date(), "Date dans le futur"),
    password: z.string().min(8).max(72),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;