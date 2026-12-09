// Dépôt, retrait, virement interne ou par IBAN.
// Les règles sont vérifiées ici pour guider l'utilisateur, puis revérifiées par le serveur.
import { api, requireUser } from '../api.js';
import { $, $$, busy, clearMessage, esc, money, params, setFlash, showMessage, typeLabel } from '../ui.js';

const form = $('#op');
const msg = $('#msg');
let type = 'iban';
let comptes = [];

const LABELS = {
    depot: { source: 'Compte à créditer', cta: 'Déposer', hint: 'Minimum 1,00 €' },
    retrait: { source: 'Compte à débiter', cta: 'Retirer', hint: 'Entre 1,00 € et 1 000,00 €' },
    interne: { source: 'Compte à débiter', cta: 'Virer', hint: 'Minimum 1,00 €' },
    iban: { source: 'Compte à débiter', cta: 'Envoyer', hint: 'Minimum 1,00 €' },
};

const option = (c) => `<option value="${c.id}"${c.statut === 'bloque' ? ' disabled' : ''}>${esc(typeLabel(c.type))} · ${esc(money(c.balance))}${c.statut === 'bloque' ? ' (bloqué)' : ''}</option>`;
const source = () => comptes.find((c) => c.id === Number(form.source.value));
const parseAmount = () => form.amount.value.replace(/\s/g, '').replace(',', '.');

// Message d'erreur local, ou '' si le montant respecte les règles de gestion
const check = () => {
    const raw = parseAmount();
    const n = Number(raw);
    const src = source();
    if (!raw) return '';
    if (!/^\d+(\.\d{1,2})?$/.test(raw)) return 'Montant invalide. Nombre positif, 2 décimales au plus.';
    if (n < 1) return 'Montant trop faible. Le minimum est de 1,00 €.';
    if (type === 'retrait' && n > 1000) return 'Plafond dépassé. Un retrait est limité à 1 000,00 €.';
    if (type !== 'depot' && src && n > Number(src.balance)) return `Solde insuffisant. Il reste ${money(src.balance)} sur ce compte.`;
    return '';
};

const refresh = () => {
    const l = LABELS[type];
    $('#source-label').textContent = l.source;
    $('#m-hint').textContent = l.hint;
    $$('[data-for]').forEach((f) => { f.hidden = !f.dataset.for.split(' ').includes(type); });

    // Le compte à créditer doit être différent du compte débité
    const others = comptes.filter((c) => c.id !== Number(form.source.value));
    const keep = form.dest.value;
    form.dest.innerHTML = others.length ? others.map(option).join('') : '<option value="">Aucun autre compte</option>';
    if (others.some((c) => String(c.id) === keep)) form.dest.value = keep;

    const error = check();
    if (error) {
        const [title, ...rest] = error.split('. ');
        showMessage(msg, 'error', `${title}.`, rest.join('. '));
    } else {
        clearMessage(msg);
    }

    const src = source();
    const n = Number(parseAmount());
    const valid = !error && n >= 1 && src;
    $('#after').textContent = valid ? `Solde après l'opération : ${money(Number(src.balance) + (type === 'depot' ? n : -n))}` : '';
    $('#go').disabled = !valid || (type === 'interne' && !others.length);
    $('#go').textContent = valid ? `${l.cta} ${money(n)}` : l.cta;
};

$$('.segmented button').forEach((btn) => btn.addEventListener('click', () => {
    $$('.segmented button').forEach((b) => b.setAttribute('aria-pressed', b === btn));
    type = btn.dataset.t;
    refresh();
}));
form.addEventListener('input', refresh);

form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (check()) return;

    const amount = parseAmount();
    const label = form.label.value.trim() || undefined;
    const compteId = Number(form.source.value);
    const request = {
        depot: ['/operations/depot', { compte_id: compteId, amount, label }],
        retrait: ['/operations/retrait', { compte_id: compteId, amount, label }],
        interne: ['/operations/virement', { from_compte_id: compteId, to_compte_id: Number(form.dest.value), amount, label }],
        iban: ['/operations/virement', { from_compte_id: compteId, to_iban: form.iban.value, amount, label }],
    }[type];

    busy($('#go'), async () => {
        try {
            const { compte } = await api(request[0], { method: 'POST', body: request[1] });
            const done = { depot: 'Dépôt enregistré.', retrait: 'Retrait effectué.', interne: 'Virement effectué.', iban: 'Virement envoyé.' }[type];
            setFlash('success', done, `${money(amount)} · nouveau solde ${money(compte.balance)}.`);
            location.href = `compte.html?id=${compteId}`;
        } catch (err) {
            const fieldError = Object.values(err.errors).flat()[0];
            showMessage(msg, 'error', 'Opération refusée.', fieldError ?? err.message);
        }
    }).then(refresh);
});

try {
    await requireUser();
    ({ comptes } = await api('/comptes'));

    if (!comptes.length) {
        form.innerHTML = '<p class="empty"><strong>Aucun compte</strong>Ouvrez d\'abord un compte. <a href="compte.html#ouvrir">Ouvrir un compte</a></p>';
    } else {
        form.source.innerHTML = comptes.map(option).join('');
        const wanted = comptes.find((c) => c.id === Number(params.get('compte')) && c.statut === 'actif')
            ?? comptes.find((c) => c.statut === 'actif');
        if (wanted) form.source.value = wanted.id;
        if (params.get('type')) $(`[data-t="${CSS.escape(params.get('type'))}"]`)?.click();
        refresh();
    }
} catch (err) {
    showMessage(msg, 'error', 'Chargement impossible.', err.message);
}
