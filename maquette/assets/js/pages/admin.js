import { api, requireUser } from '../api.js';
import { deleteClient } from '../admin-shared.js';
import { $, esc, initials, money, setupLogout, showFlash, showLoadError, showMessage, typeLabel } from '../ui.js';

setupLogout();
showFlash($('#flash'));

const row = (c) => `
    <li>
        <span class="avatar" aria-hidden="true">${esc(initials(c.firstname, c.lastname))}</span>
        <span class="grow"><span class="title">${esc(c.firstname)} ${esc(c.lastname)}</span>
            <span class="sub">${esc(c.email)} · ${esc(c.phone)} · ${c.nb_comptes} compte${c.nb_comptes > 1 ? 's' : ''}</span></span>
        <span class="btns">
            <a class="btn sm btn-ghost" href="admin-client.html?id=${c.id}">Voir</a>
            <a class="btn sm btn-ghost" href="admin-modifier.html?id=${c.id}">Modifier</a>
            <button class="btn sm btn-danger-soft" type="button" data-delete="${c.id}" aria-label="Supprimer ${esc(c.firstname)} ${esc(c.lastname)}">Supprimer</button>
        </span>
    </li>`;

// Recherche côté serveur (nom, prénom, email ou IBAN), relancée 250 ms après la frappe
let searchId = 0;
const loadClients = async (search = '') => {
    const id = ++searchId;
    const { clients, pagination } = await api(`/admin/clients?limit=100&search=${encodeURIComponent(search)}`);
    if (id !== searchId) return; // une recherche plus récente est partie entre-temps
    $('#count').textContent = `· ${pagination.total}`;
    $('#clients').innerHTML = clients.length
        ? clients.map(row).join('')
        : `<li class="empty"><strong>Aucun client trouvé</strong>Essayez un nom, un e-mail ou un morceau d'IBAN.</li>`;
};

let timer;
$('#q').addEventListener('input', (e) => {
    clearTimeout(timer);
    timer = setTimeout(() => loadClients(e.target.value.trim()).catch(showLoadError), 250);
});

$('#clients').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-delete]');
    if (!btn) return;
    try {
        if (await deleteClient(btn.dataset.delete)) {
            showMessage($('#flash'), 'success', 'Client supprimé.', 'Le client et ses comptes ont été retirés.');
            await Promise.all([loadClients($('#q').value.trim()), loadStats()]);
        }
    } catch (err) {
        showMessage($('#flash'), 'error', 'Suppression impossible.', err.message);
    }
});

const loadStats = async () => {
    const s = await api('/admin/stats');
    $('#s-clients').textContent = s.nb_clients.toLocaleString('fr-FR');
    $('#s-comptes').textContent = s.nb_comptes.toLocaleString('fr-FR');
    $('#s-types').textContent = s.comptes_par_type.map((t) => `${t.nb} ${typeLabel(t.type)}`).join(' · ');
    $('#s-depots').textContent = money(s.total_depots);
    $('#s-nb-depots').textContent = `${s.nb_depots} dépôts · ${money(s.total_soldes)} sur les comptes`;
};

try {
    await requireUser({ admin: true });
    await Promise.all([loadStats(), loadClients()]);
} catch (err) {
    showLoadError(err);
}
