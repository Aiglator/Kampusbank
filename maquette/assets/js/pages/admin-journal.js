import { api, requireUser } from '../api.js';
import { $, $$, esc, money, setupLogout, showLoadError, showMessage } from '../ui.js';

setupLogout();

const LABELS = {
    'auth.register': 'Inscription',
    'auth.login': 'Connexion',
    'auth.login_failed': 'Connexion refusée',
    'auth.logout': 'Déconnexion',
    'auth.profile_update': 'Profil modifié',
    'compte.create': 'Compte ouvert',
    'compte.close': 'Compte fermé',
    'compte.delete': 'Compte fermé', // anciens événements
    'operation.depot': 'Dépôt',
    'operation.retrait': 'Retrait',
    'operation.virement': 'Virement',
    'admin.client.update': 'Client modifié',
    'admin.client.suspend': 'Client suspendu',
    'admin.client.reactivate': 'Client réactivé',
    'admin.client.delete': 'Client supprimé', // anciens événements
    'admin.compte.statut': 'Statut de compte',
};

// Détails lisibles : montant en euros, IBAN, statut…
const describe = (e) => {
    const d = e.details ?? {};
    const parts = [];
    if (d.amount) parts.push(money(d.amount));
    if (d.from && d.to) parts.push(`${d.from} → ${d.to}`);
    else if (d.iban) parts.push(d.iban);
    if (d.statut) parts.push(d.statut === 'bloque' ? 'bloqué' : 'débloqué');
    if (d.owner) parts.push(`titulaire ${d.owner}`);
    if (d.email && e.type !== 'auth.login_failed') parts.push(d.email);
    if (d.email && e.type === 'auth.login_failed') parts.push(`essai avec ${d.email}`);
    if (d.fields) parts.push(`champs : ${d.fields.join(', ')}`);
    if (d.client_id && !d.email) parts.push(`client n°${d.client_id}`);
    if (d.compte_id) parts.push(`compte n°${d.compte_id}`);
    return parts.join(' · ') || '—';
};

const row = (e) => `
    <tr>
        <td class="muted" style="white-space: nowrap;">${esc(new Date(e.at).toLocaleString('fr-FR'))}</td>
        <td><strong>${esc(LABELS[e.type] ?? e.type)}</strong>${e.type === 'auth.login_failed' ? ' <span class="pill ko">échec</span>' : ''}</td>
        <td>${esc(e.email ?? '—')}${e.admin ? ' <span class="badge-admin">Admin</span>' : ''}</td>
        <td class="muted" style="overflow-wrap: anywhere;">${esc(describe(e))}</td>
    </tr>`;

let type = '';
let page = 1;

const load = async (append = false) => {
    const query = new URLSearchParams({ page: String(page), limit: '50', ...(type && { type }) });
    const { enabled, entries, pagination } = await api(`/admin/journal?${query}`);

    if (!enabled) {
        showMessage($('#flash'), 'warn', 'Journal indisponible.', 'MongoDB n\'est pas démarré : lancez « docker compose up -d » à la racine du projet.');
    }
    $('#count').textContent = pagination.total;
    $('#rows').innerHTML = (append ? $('#rows').innerHTML : '') + entries.map(row).join('');
    $('#empty').hidden = pagination.total > 0;
    $('#more').hidden = page >= pagination.pages;
};

$$('.segmented button').forEach((btn) => btn.addEventListener('click', () => {
    $$('.segmented button').forEach((b) => b.setAttribute('aria-pressed', b === btn));
    type = btn.dataset.type;
    page = 1;
    load().catch(showLoadError);
}));

$('#more').addEventListener('click', () => {
    page += 1;
    load(true).catch(showLoadError);
});

try {
    await requireUser({ admin: true });
    await load();
} catch (err) {
    showLoadError(err);
}
