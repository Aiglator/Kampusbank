// Connexion client (connexion.html) et administrateur (admin-connexion.html)
import { api } from '../api.js';
import { $, busy, clearFieldErrors, clearMessage, params, showFieldErrors, showMessage } from '../ui.js';

const form = $('#login');
const msg = $('#msg');
const adminPage = document.body.dataset.page === 'admin';
const home = (user) => (user.admin ? 'admin.html' : 'accueil.html');

// Déjà connecté : on file directement vers son espace
api('/auth/me').then(({ user }) => {
    if (!adminPage || user.admin) location.replace(home(user));
}).catch(() => {});

if (params.has('expire')) showMessage(msg, 'info', 'Session terminée.', 'Reconnectez-vous pour continuer.');
if (params.has('refus')) showMessage(msg, 'error', 'Accès refusé.', 'Ce compte n\'a pas les droits administrateur.');

form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearMessage(msg);
    clearFieldErrors(form);

    busy(form.querySelector('[type="submit"]'), async () => {
        try {
            const { user } = await api('/auth/login', {
                method: 'POST',
                body: { email: form.email.value, password: form.password.value },
            });

            if (adminPage && !user.admin) {
                await api('/auth/logout', { method: 'POST' });
                showMessage(msg, 'error', 'Accès refusé.', 'Ce compte n\'a pas les droits administrateur.');
                return;
            }
            location.href = home(user);
        } catch (err) {
            if (err.status === 429) showMessage(msg, 'warn', 'Trop de tentatives.', 'Connexion bloquée 15 minutes par sécurité.');
            else if (err.status === 400) showFieldErrors(form, err.errors);
            else if (err.status === 403) showMessage(msg, 'neutral', 'Compte suspendu.', 'Contactez votre conseiller.');
            else showMessage(msg, 'error', err.status === 401 ? 'Identifiants incorrects.' : 'Erreur.', err.status === 401 ? 'Vérifiez votre e-mail et votre mot de passe.' : err.message);
        }
    });
});
