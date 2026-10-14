import { csrfSync } from 'csrf-sync';

// Jeton stocké en session, envoyé par le front dans l'en-tête x-csrf-token
// GET, HEAD et OPTIONS ne sont pas vérifiés
export const { csrfSynchronisedProtection, generateToken } = csrfSync({
    getTokenFromRequest: (req) => req.get('x-csrf-token'),
    errorConfig: { statusCode: 403, message: 'Jeton CSRF invalide', code: 'EBADCSRFTOKEN' },
});
