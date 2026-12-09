import { api } from '../api.js';
import { $, $$, busy, clearFieldErrors, clearMessage, setFlash, showFieldErrors, showMessage } from '../ui.js';

const form = $('#register');
const msg = $('#msg');

// Règles du mot de passe cochées pendant la saisie (le serveur les revérifie)
const rules = { len: (v) => v.length >= 8, maj: (v) => /[A-Z]/.test(v), num: (v) => /\d/.test(v) };
form.password.addEventListener('input', () => {
    $$('#rules li').forEach((li) => li.classList.toggle('ok', rules[li.dataset.rule](form.password.value)));
});

form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearMessage(msg);
    clearFieldErrors(form);

    const body = Object.fromEntries(new FormData(form));
    body.phone = body.phone.replace(/\s/g, '');

    busy(form.querySelector('[type="submit"]'), async () => {
        try {
            await api('/auth/register', { method: 'POST', body });
            setFlash('success', `Bienvenue ${body.firstname} !`, 'Votre espace est prêt. Ouvrez votre premier compte bancaire.');
            location.href = 'accueil.html';
        } catch (err) {
            if (err.status === 400 || err.status === 409) {
                showFieldErrors(form, err.errors);
                showMessage(msg, 'error', 'Le formulaire contient des erreurs.', err.status === 409 ? err.message : 'Corrigez les champs signalés.');
            } else {
                showMessage(msg, 'error', 'Inscription impossible.', err.message);
            }
        }
    });
});
