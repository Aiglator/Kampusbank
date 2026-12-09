import bcrypt from 'bcrypt';
import { UserModel, type PublicUser } from '../models/user.model.ts';
import { emailTaken, HttpError } from '../utils/httpError.ts';
import type { LoginInput, RegisterInput, UpdateProfileInput } from '../validators/auth.validator.ts';

const BCRYPT_ROUNDS = 10;

// Comparé quand l'email est inconnu : même temps de réponse qu'avec un vrai compte
const DUMMY_HASH = '$2b$10$tiKQrUPNNa46t.v/eLHv/u5VAiWSFQzq6POjq3hNVJKeEAOtvDE5S';

export const AuthService = {
    // Le mot de passe est haché avant d'être enregistré, jamais stocké en clair
    async register({ password, ...data }: RegisterInput): Promise<PublicUser> {
        if (await UserModel.emailExists(data.email)) throw emailTaken();

        return UserModel.create({ ...data, password: await bcrypt.hash(password, BCRYPT_ROUNDS) });
    },

    async login({ email, password }: LoginInput): Promise<PublicUser> {
        const found = await UserModel.findByEmailWithPassword(email);
        const valid = await bcrypt.compare(password, found?.password ?? DUMMY_HASH);

        if (!found || !valid) throw new HttpError(401, 'Email ou mot de passe incorrect');

        // Vérifié après le mot de passe : on ne révèle la suspension qu'au titulaire
        if (found.suspended_at) throw new HttpError(403, 'Ce compte est suspendu, contactez votre conseiller');

        const { password: _, ...user } = found;
        return user;
    },

    // null si l'utilisateur a été supprimé entre-temps (par un admin)
    getUser(id: number): Promise<PublicUser | null> {
        return UserModel.findById(id);
    },

    async updateProfile(id: number, data: UpdateProfileInput): Promise<PublicUser> {
        if (data.email && (await UserModel.emailTakenByOther(data.email, id))) throw emailTaken();

        return UserModel.update(id, data);
    },
};
