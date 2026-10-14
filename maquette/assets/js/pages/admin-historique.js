import { api, requireUser } from '../api.js';
import { statutPill } from '../admin-shared.js';
import {
    $, $$, counterparty, dateShort, esc, isIncoming, money, params, setupLogout, showLoadError, signedAmount, txKind, txTitle, typeLabel,
} from '../ui.js';

setupLogout();

let transactions = [];

const FILTERS = {
    all: () => true,
    depot: (t) => t.type === 'depot',
    retrait: (t) => t.type === 'retrait',
    emis: (t) => t.type === 'virement' && !isIncoming(t),
    recu: (t) => t.type === 'virement' && isIncoming(t),
};

const render = (filter) => {
    const rows = transactions.filter(FILTERS[filter]);
    $('#rows').innerHTML = rows.map((t) => `
        <tr>
            <td class="muted">${esc(dateShort(t.created_at))}</td>
            <td><strong>${esc(txTitle(t))}</strong></td>
            <td class="muted">${esc(txKind(t))}</td>
            <td class="mono muted">${esc(counterparty(t))}</td>
            <td class="${isIncoming(t) ? 'pos' : ''}"><strong>${esc(signedAmount(t))}</strong></td>
        </tr>`).join('');
    $('#no-tx').hidden = rows.length > 0;
};

$$('.segmented button').forEach((btn) => btn.addEventListener('click', () => {
    $$('.segmented button').forEach((b) => b.setAttribute('aria-pressed', b === btn));
    render(btn.dataset.f);
}));

try {
    await requireUser({ admin: true });
    const data = await api(`/admin/comptes/${Number(params.get('id'))}/transactions?limit=100`);
    const { compte } = data;
    transactions = data.transactions;

    const owner = `${compte.owner.firstname} ${compte.owner.lastname}`;
    document.title = `${typeLabel(compte.type)} de ${owner} — Administration KampusBank`;
    $('#back').href = `admin-client.html?id=${compte.owner.id}`;
    $('#back').textContent = `← ${owner}`;
    $('#ct').textContent = `${typeLabel(compte.type)} · ${owner}`;
    $('#statut').innerHTML = statutPill(compte.statut);
    $('#iban').textContent = compte.iban;
    $('#balance').textContent = money(compte.balance);
    $('#count').textContent = `· ${data.pagination.total}`;

    const sum = (list) => list.reduce((total, t) => total + Number(t.amount), 0);
    $('#in').textContent = `+${money(sum(transactions.filter(isIncoming)))}`;
    $('#out').textContent = `−${money(sum(transactions.filter((t) => !isIncoming(t))))}`;

    render('all');
} catch (err) {
    showLoadError(err);
}
