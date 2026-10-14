import { api, requireUser } from '../api.js';
import { setStatut, statutPill, toggleButton } from '../admin-shared.js';
import { $, $$, esc, money, setupLogout, showLoadError, showMessage, typeLabel } from '../ui.js';

setupLogout();

let statut = '';
let search = '';
let requestId = 0;

const row = (c) => `
    <li>
        <span class="grow">
            <span class="title"><a href="admin-client.html?id=${c.owner.id}" style="color: inherit;">${esc(c.owner.firstname)} ${esc(c.owner.lastname)}</a> · ${esc(typeLabel(c.type))}</span>
            <span class="sub mono">${esc(c.iban)}</span>
        </span>
        <span class="amt">${esc(money(c.balance))}</span>
        ${statutPill(c.statut)}
        <span class="btns">
            <a class="btn sm btn-ghost" href="admin-historique.html?id=${c.id}">Historique</a>
            ${toggleButton(c)}
        </span>
    </li>`;

const load = async () => {
    const id = ++requestId;
    const query = new URLSearchParams({ limit: '100', search, ...(statut && { statut }) });
    const { comptes, pagination } = await api(`/admin/comptes?${query}`);
    if (id !== requestId) return;
    $('#count').textContent = pagination.total;
    $('#comptes').innerHTML = comptes.length
        ? comptes.map(row).join('')
        : '<li class="empty"><strong>Aucun compte trouvé</strong>Essayez un autre nom ou un morceau d\'IBAN.</li>';
};

$$('.segmented button').forEach((btn) => btn.addEventListener('click', () => {
    $$('.segmented button').forEach((b) => b.setAttribute('aria-pressed', b === btn));
    statut = btn.dataset.statut;
    load().catch(showLoadError);
}));

let timer;
$('#q').addEventListener('input', (e) => {
    clearTimeout(timer);
    timer = setTimeout(() => { search = e.target.value.trim(); load().catch(showLoadError); }, 250);
});

$('#comptes').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-toggle]');
    if (!btn) return;
    btn.disabled = true;
    try {
        const { compte } = await setStatut(btn.dataset.toggle, btn.dataset.statut);
        showMessage($('#flash'), compte.statut === 'bloque' ? 'neutral' : 'success',
            compte.statut === 'bloque' ? 'Compte bloqué.' : 'Compte débloqué.',
            `${compte.owner.firstname} ${compte.owner.lastname} · ${typeLabel(compte.type)}`);
        await load();
    } catch (err) {
        showMessage($('#flash'), 'error', 'Action impossible.', err.message);
        btn.disabled = false;
    }
});

try {
    await requireUser({ admin: true });
    await load();
} catch (err) {
    showLoadError(err);
}
