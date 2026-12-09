// Aides d'affichage partagées par toutes les pages
import { api } from './api.js';

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const params = new URLSearchParams(location.search);

// Toute donnée venant de l'API passe par esc() avant d'entrer dans du HTML
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
export const money = (value) => euros.format(Number(value));

// "23 030,35 €" -> "23 030" + "<small>,35 €</small>" pour les gros montants
export const bigMoney = (value) => {
    const [int, rest] = money(value).split(',');
    return `${esc(int)}<small>,${esc(rest)}</small>`;
};

export const TYPE_LABELS = { courant: 'Compte courant', livret_a: 'Livret A', pel: 'PEL' };
export const typeLabel = (type) => TYPE_LABELS[type] ?? type;

export const dateShort = (value) => new Date(value).toLocaleDateString('fr-FR');
export const dateLong = (value) => new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
export const dayGroup = (value) => {
    const days = Math.round((startOfDay(new Date()) - startOfDay(new Date(value))) / 86400000);
    if (days === 0) return "Aujourd'hui";
    if (days === 1) return 'Hier';
    if (days < 7) return 'Cette semaine';
    return new Date(value).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }).replace(/^./, (c) => c.toUpperCase());
};

export const initials = (...names) => names.map((n) => (n ?? '').trim()[0] ?? '').join('').toUpperCase();

// Libellé et signe d'une transaction, selon son sens par rapport au(x) compte(s) affiché(s)
export const txKind = (t) => {
    if (t.type === 'depot') return 'Dépôt';
    if (t.type === 'retrait') return 'Retrait';
    if (t.sens === 'interne') return 'Virement interne';
    return t.sens === 'credit' ? 'Virement reçu' : 'Virement émis';
};
export const isIncoming = (t) => t.sens === 'credit';
export const signedAmount = (t) => (t.sens === 'interne' ? '' : isIncoming(t) ? '+' : '−') + money(t.amount);
export const counterparty = (t) => {
    if (t.type !== 'virement') return '—';
    const iban = isIncoming(t) ? t.sender_iban : t.receiver_iban;
    return iban ?? 'Compte supprimé';
};
const shortIban = (iban) => (iban ? `…${iban.slice(-8)}` : 'compte supprimé');
export const txTitle = (t) => {
    if (t.label) return t.label;
    if (t.type !== 'virement' || t.sens === 'interne') return txKind(t);
    return isIncoming(t) ? `De ${shortIban(t.sender_iban)}` : `Vers ${shortIban(t.receiver_iban)}`;
};

// Pastille de la liste : flèche entrante, sortante ou échange interne
const ARROWS = {
    in: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    out: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    interne: '<path d="M7 7h13l-3-3M17 17H4l3 3"/>',
};
export const txIcon = (t) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ARROWS[t.sens === 'interne' ? 'interne' : isIncoming(t) ? 'in' : 'out']}</svg>`;

// ---------- Messages (style Notion : icône, phrase en gras, explication) ----------
const ICONS = {
    success: '<path d="m5 12 5 5 9-10"/>',
    error: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5M12 16v.5"/>',
    warn: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    neutral: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
};

export const messageHtml = (type, title, text = '') => `
    <div class="msg ${type}" role="${type === 'error' || type === 'warn' ? 'alert' : 'status'}">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[type]}</svg>
        <span><strong>${esc(title)}</strong> ${esc(text)}</span>
    </div>`;

export const showMessage = (container, type, title, text) => {
    container.innerHTML = messageHtml(type, title, text);
    container.hidden = false;
};

export const clearMessage = (container) => {
    container.innerHTML = '';
    container.hidden = true;
};

// Message à afficher sur la page suivante (après une redirection)
export const setFlash = (type, title, text) => sessionStorage.setItem('flash', JSON.stringify({ type, title, text }));
export const showFlash = (container) => {
    const raw = sessionStorage.getItem('flash');
    if (!raw) return;
    sessionStorage.removeItem('flash');
    const { type, title, text } = JSON.parse(raw);
    showMessage(container, type, title, text);
};

// ---------- Erreurs de formulaire renvoyées par l'API (400 / 409) ----------
export const clearFieldErrors = (form) => {
    $$('.field-error[data-api]', form).forEach((el) => el.remove());
    $$('[aria-invalid="true"]', form).forEach((el) => el.removeAttribute('aria-invalid'));
};

export const showFieldErrors = (form, errors = {}) => {
    clearFieldErrors(form);
    for (const [name, messages] of Object.entries(errors)) {
        const input = form.elements[name];
        if (!input || !messages?.length) continue;
        input.setAttribute('aria-invalid', 'true');
        const span = document.createElement('span');
        span.className = 'field-error';
        span.dataset.api = '';
        span.id = `${input.id}-err`;
        span.textContent = messages[0];
        input.setAttribute('aria-describedby', span.id);
        input.closest('.field').append(span);
    }
    $('[aria-invalid="true"]', form)?.focus();
};

// Désactive le bouton pendant l'appel pour éviter les doubles envois
export const busy = async (button, fn) => {
    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Un instant…';
    try {
        return await fn();
    } finally {
        button.disabled = false;
        button.textContent = label;
    }
};

// ---------- Déconnexion ----------
export const setupLogout = () => {
    $$('[data-logout]').forEach((btn) => btn.addEventListener('click', async () => {
        try { await api('/auth/logout', { method: 'POST' }); } catch { /* déjà déconnecté */ }
        location.href = btn.dataset.logout || 'index.html';
    }));
};

// Erreur bloquante au chargement d'une page
export const showLoadError = (err) => {
    const main = $('main');
    main.insertAdjacentHTML('afterbegin', messageHtml('error', 'Chargement impossible.', err.message));
};
