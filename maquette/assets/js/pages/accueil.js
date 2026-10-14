import { api, requireUser } from '../api.js';
import {
    $, bigMoney, dateLong, dayGroup, esc, initials, isIncoming, money, setupLogout, showFlash,
    showLoadError, signedAmount, txIcon, txKind, txTitle, typeLabel,
} from '../ui.js';

setupLogout();
showFlash($('#flash'));

const accountCard = (c, main) => `
    <a class="account${main ? ' main' : ''}${c.statut === 'bloque' ? ' blocked' : ''}" href="compte.html?id=${c.id}">
        <span class="head">${esc(typeLabel(c.type))}<span${main ? '' : ' class="muted"'}>${c.statut === 'bloque' ? 'Bloqué' : 'Actif'}</span></span>
        <span class="bal">${esc(money(c.balance))}</span>
        <span class="iban${main ? '' : ' muted'}">${esc(c.iban)}</span>
    </a>`;

const txRow = (t) => `
    <li>
        <span class="dot${isIncoming(t) ? ' in' : ''}" aria-hidden="true">${txIcon(t)}</span>
        <span class="grow"><span class="title">${esc(txTitle(t))}</span><span class="sub">${esc(txKind(t))}</span></span>
        <span class="amt${isIncoming(t) ? ' pos' : ''}">${esc(signedAmount(t))}</span>
    </li>`;

try {
    await requireUser();
    const [{ user, comptes, totalBalance }, { transactions }] = await Promise.all([
        api('/dashboard'),
        api('/transactions?limit=100'),
    ]);

    $('#greeting').textContent = `Bonjour ${user.firstname}`;
    $('#avatar').textContent = initials(user.firstname, user.lastname);
    $('#solde').textContent = `Solde total · ${comptes.length} compte${comptes.length > 1 ? 's' : ''}`;
    $('#total').innerHTML = bigMoney(totalBalance);

    // Entrées du mois en cours (virements internes exclus)
    const now = new Date();
    const monthIn = transactions
        .filter((t) => isIncoming(t) && new Date(t.created_at).getMonth() === now.getMonth() && new Date(t.created_at).getFullYear() === now.getFullYear())
        .reduce((sum, t) => sum + Number(t.amount), 0);
    $('#month-in').textContent = monthIn > 0 ? `+${money(monthIn)} reçus ce mois` : '';

    $('#accounts').innerHTML = comptes.length
        ? comptes.map((c, i) => accountCard(c, i === 0)).join('')
        : '<div class="card empty" style="grid-column: 1 / -1;"><strong>Aucun compte pour l\'instant</strong>Ouvrez un compte courant, un Livret A ou un PEL. <a href="compte.html#ouvrir">Ouvrir un compte</a></div>';

    // 6 dernières opérations, groupées par jour
    const recent = transactions.slice(0, 6);
    if (!recent.length) {
        $('#recent').innerHTML = '<p class="empty"><strong>Aucune opération pour l\'instant</strong>Vos dépôts, retraits et virements apparaîtront ici.</p>';
    } else {
        const groups = new Map();
        recent.forEach((t) => groups.set(dayGroup(t.created_at), [...(groups.get(dayGroup(t.created_at)) ?? []), t]));
        $('#recent').innerHTML = [...groups].map(([title, items]) =>
            `<h3 class="group-title">${esc(title)}</h3><ul class="list">${items.map(txRow).join('')}</ul>`).join('');
    }

    $('#p-email').textContent = user.email;
    $('#p-phone').textContent = user.phone.replace(/(\d{2})(?=\d)/g, '$1 ');
    $('#p-address').textContent = `${user.address}, ${user.postal_code} ${user.city}`;
    $('#p-birth').textContent = dateLong(user.birth_date);
} catch (err) {
    showLoadError(err);
}
