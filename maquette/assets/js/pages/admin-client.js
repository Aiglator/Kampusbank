import { api, requireUser } from '../api.js';
import { reactivateClient, setStatut, statutPill, suspendClient, toggleButton } from '../admin-shared.js';
import {
    $, dateLong, esc, initials, money, params, setupLogout, showFlash, showLoadError, showMessage, typeLabel,
} from '../ui.js';

setupLogout();
showFlash($('#flash'));

const id = Number(params.get('id'));
let suspended = false;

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
    suspended = Boolean(client.suspended_at);
    $('#since').textContent = suspended
        ? `Suspendu depuis le ${dateLong(client.suspended_at)} · ID ${client.id}`
        : `Client depuis le ${dateLong(client.created_at)} · ID ${client.id}`;
    $('#suspend').textContent = suspended ? 'Réactiver' : 'Suspendre';
    $('#suspend').className = `btn ${suspended ? 'btn-primary' : 'btn-danger-soft'}`;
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

$('#suspend').addEventListener('click', async () => {
    try {
        if (suspended) {
            await reactivateClient(id);
            showMessage($('#flash'), 'success', 'Client réactivé.', 'Il peut de nouveau se connecter.');
        } else if (await suspendClient(id)) {
            showMessage($('#flash'), 'neutral', 'Client suspendu.', 'Ses données sont conservées, il ne peut plus se connecter.');
        } else {
            return;
        }
        await load();
    } catch (err) {
        showMessage($('#flash'), 'error', 'Action impossible.', err.message);
    }
});

try {
    await requireUser({ admin: true });
    await load();
} catch (err) {
    showLoadError(err);
}
