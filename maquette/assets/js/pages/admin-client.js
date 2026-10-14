import { api, requireUser } from '../api.js';
import { deleteClient, setStatut, statutPill, toggleButton } from '../admin-shared.js';
import {
    $, dateLong, esc, initials, money, params, setFlash, setupLogout, showFlash, showLoadError, showMessage, typeLabel,
} from '../ui.js';

setupLogout();
showFlash($('#flash'));

const id = Number(params.get('id'));

const compteRow = (c) => `
    <li>
        <span class="grow"><span class="title">${esc(typeLabel(c.type))} ${statutPill(c.statut)}</span><span class="sub mono">${esc(c.iban)}</span></span>
        <span class="amt">${esc(money(c.balance))}</span>
        <span class="btns">
            <a class="btn sm btn-ghost" href="admin-historique.html?id=${c.id}">Historique</a>
            ${toggleButton(c)}
        </span>
    </li>`;

const load = async () => {
    const { client, comptes, totalBalance } = await api(`/admin/clients/${id}`);
    const name = `${client.firstname} ${client.lastname}`;
    document.title = `${name} — Administration KampusBank`;
    $('#avatar').textContent = initials(client.firstname, client.lastname);
    $('#nom').textContent = name;
    $('#since').textContent = `Client depuis le ${dateLong(client.created_at)} · ID ${client.id}`;
    $('#edit').href = `admin-modifier.html?id=${client.id}`;
    $('#i-email').textContent = client.email;
    $('#i-phone').textContent = client.phone.replace(/(\d{2})(?=\d)/g, '$1 ');
    $('#i-address').textContent = `${client.address}, ${client.postal_code} ${client.city}`;
    $('#i-birth').textContent = dateLong(client.birth_date);
    $('#total').textContent = money(totalBalance);
    $('#comptes').innerHTML = comptes.length
        ? comptes.map(compteRow).join('')
        : '<li class="empty"><strong>Aucun compte</strong>Ce client n\'a ouvert aucun compte.</li>';
};

$('#comptes').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-toggle]');
    if (!btn) return;
    btn.disabled = true;
    try {
        const { compte } = await setStatut(btn.dataset.toggle, btn.dataset.statut);
        showMessage($('#flash'), compte.statut === 'bloque' ? 'neutral' : 'success',
            compte.statut === 'bloque' ? 'Compte bloqué.' : 'Compte débloqué.',
            `${typeLabel(compte.type)} · ${compte.iban}`);
        await load();
    } catch (err) {
        showMessage($('#flash'), 'error', 'Action impossible.', err.message);
        btn.disabled = false;
    }
});

$('#delete').addEventListener('click', async () => {
    try {
        if (await deleteClient(id)) {
            setFlash('success', 'Client supprimé.', `${$('#nom').textContent} et ses comptes ont été retirés.`);
            location.href = 'admin.html';
        }
    } catch (err) {
        showMessage($('#flash'), 'error', 'Suppression impossible.', err.message);
    }
});

try {
    await requireUser({ admin: true });
    await load();
} catch (err) {
    showLoadError(err);
}
