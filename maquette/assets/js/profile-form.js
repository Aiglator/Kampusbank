// Formulaire d'informations personnelles, partagé par profil.html (le client)
// et admin-modifier.html (l'administrateur) : seuls les champs modifiés sont envoyés.
import { api } from './api.js';
import { busy, clearFieldErrors, clearMessage, showFieldErrors, showMessage } from './ui.js';

const FIELDS = ['firstname', 'lastname', 'email', 'phone', 'birth_date', 'address', 'postal_code', 'city'];

const values = (person) => Object.fromEntries(FIELDS.map((f) => [f, f === 'birth_date' ? person[f].slice(0, 10) : person[f]]));

export function setupProfileForm(form, msg, person, { endpoint, onSaved }) {
    let initial = values(person);
    FIELDS.forEach((f) => { form.elements[f].value = initial[f]; });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        clearMessage(msg);
        clearFieldErrors(form);

        const changed = {};
        FIELDS.forEach((f) => {
            const value = form.elements[f].value.trim();
            if (value !== initial[f]) changed[f] = f === 'phone' ? value.replace(/\s/g, '') : value;
        });
        if (!Object.keys(changed).length) {
            showMessage(msg, 'info', 'Rien à enregistrer.', 'Aucun champ n\'a été modifié.');
            return;
        }

        busy(form.querySelector('[type="submit"]'), async () => {
            try {
                const data = await api(endpoint, { method: 'PATCH', body: changed });
                initial = values(data.user ?? data.client);
                onSaved(data.user ?? data.client);
            } catch (err) {
                if (err.status === 400 || err.status === 409) {
                    showFieldErrors(form, err.errors);
                    showMessage(msg, 'error', 'Modification refusée.', err.status === 409 ? err.message : 'Corrigez les champs signalés.');
                } else {
                    showMessage(msg, 'error', 'Modification impossible.', err.message);
                }
            }
        });
    });
}
