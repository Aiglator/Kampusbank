import { api, requireUser } from '../api.js';
import {
    $, $$, bigMoney, busy, counterparty, dateLong, dateShort, esc, initials, isIncoming, messageHtml,
    params, setFlash, setupLogout, showFlash, showLoadError, showMessage, signedAmount, txKind, txTitle, typeLabel,
} from '../ui.js';

setupLogout();
showFlash($('#flash'));

let transactions = [];

const renderRows = (filter) => {
    const rows = transactions.filter((t) => filter === 'all' || (filter === 'in') === isIncoming(t));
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

$$('#historique .segmented button').forEach((btn) => btn.addEventListener('click', () => {
    $$('#historique .segmented button').forEach((b) => b.setAttribute('aria-pressed', b === btn));
    renderRows(btn.dataset.f);
}));

// Ouverture d'un compte
$('#open').addEventListener('submit', (e) => {
    e.preventDefault();
    const type = new FormData(e.target).get('type');
    busy(e.target.querySelector('[type="submit"]'), async () => {
        try {
            const { compte } = await api('/comptes', { method: 'POST', body: { type } });
            setFlash('success', `${typeLabel(compte.type)} ouvert.`, `IBAN attribué : ${compte.iban}`);
            location.href = `compte.html?id=${compte.id}`;
        } catch (err) {
            showMessage($('#open-msg'), 'error', 'Ouverture impossible.', err.message);
        }
    });
});

try {
    const user = await requireUser();
    $('#avatar').textContent = initials(user.firstname, user.lastname);

    const { comptes } = await api('/comptes');
    if (!comptes.length) {
        $('#switcher').hidden = true;
        $('#ouvrir').scrollIntoView();
    } else {
        const id = Number(params.get('id')) || comptes[0].id;
        $('#switcher').innerHTML = comptes.map((c) =>
            `<a href="compte.html?id=${c.id}"${c.id === id ? ' aria-current="page"' : ''}>${esc(typeLabel(c.type))}</a>`).join('');

        const data = await api(`/comptes/${id}/transactions?limit=100`);
        const { compte } = data;
        transactions = data.transactions;
        document.title = `${typeLabel(compte.type)} — KampusBank`;

        const blocked = compte.statut === 'bloque';
        $('#titre').textContent = typeLabel(compte.type);
        $('#statut').textContent = blocked ? 'Bloqué' : 'Actif';
        $('#statut').classList.add(blocked ? 'ko' : 'ok');
        $('#created').textContent = `Ouvert le ${dateLong(compte.created_at)}`;
        $('#balance').innerHTML = bigMoney(compte.balance);
        $('#iban').textContent = compte.iban;
        $('#copy').addEventListener('click', async () => {
            await navigator.clipboard.writeText(compte.iban);
            $('#copy').textContent = 'Copié';
        });

        $('#actions').innerHTML = blocked
            ? messageHtml('neutral', 'Compte bloqué.', 'Aucune opération n\'est possible. Contactez votre conseiller.')
            : `<a class="btn btn-primary" href="virement.html?type=depot&compte=${id}">Déposer</a>
               <a class="btn btn-soft" href="virement.html?type=retrait&compte=${id}">Retirer</a>
               <a class="btn btn-soft" href="virement.html?compte=${id}">Virer</a>`;

        // Fermeture : uniquement à 0,00 € et compte actif (le serveur revérifie)
        const empty = Number(compte.balance) === 0;
        $('#close').hidden = false;
        $('#close').innerHTML = empty && !blocked
            ? `<div class="msg neutral" style="flex-wrap: wrap; align-items: center;"><p style="flex: 1 1 320px;"><strong>Solde à 0,00 €.</strong> Vous pouvez fermer ce compte.</p><button class="btn sm btn-danger" type="button" id="close-btn">Fermer le compte</button></div>`
            : `<div class="msg warn" style="flex-wrap: wrap; align-items: center;"><p style="flex: 1 1 320px;"><strong>Fermeture impossible pour l'instant.</strong> ${blocked ? 'Ce compte est bloqué.' : 'Un compte ne se ferme qu\'avec un solde de 0,00 €.'}</p><button class="btn sm" type="button" disabled>Fermer le compte</button></div>`;

        const dialog = $('#confirm-close');
        $('#close-btn')?.addEventListener('click', () => dialog.showModal());
        $('[value="cancel"]', dialog).addEventListener('click', (e) => { e.preventDefault(); dialog.close(); });
        $('[value="ok"]', dialog).addEventListener('click', async (e) => {
            e.preventDefault();
            dialog.close();
            try {
                await api(`/comptes/${id}`, { method: 'DELETE' });
                setFlash('success', 'Compte fermé.', `${typeLabel(compte.type)} clôturé, son historique est conservé.`);
                location.href = 'accueil.html';
            } catch (err) {
                showMessage($('#flash'), 'error', 'Fermeture refusée.', err.message);
            }
        });

        $('#detail').hidden = false;
        $('#historique').hidden = false;
        renderRows('all');
        if (location.hash === '#historique') $('#historique').scrollIntoView();
    }
    if (location.hash === '#ouvrir') $('#ouvrir').scrollIntoView();
} catch (err) {
    showLoadError(err);
}
