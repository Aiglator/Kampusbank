// Actions administrateur partagées : suppression d'un client (en deux temps) et blocage d'un compte
import { api } from './api.js';
import { esc, money } from './ui.js';

// Fenêtre de confirmation : il faut taper SUPPRIMER pour activer le bouton
const dialog = document.createElement('dialog');
dialog.setAttribute('aria-labelledby', 'dlg-title');
dialog.innerHTML = `
    <form class="dialog-body" method="dialog">
        <span class="icon-circle"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></span>
        <h2 id="dlg-title" style="font-size: 24px;"></h2>
        <p class="muted" id="dlg-text"></p>
        <div class="field"><label for="dlg-confirm">Pour confirmer, tapez <span class="mono">SUPPRIMER</span></label><input class="input" id="dlg-confirm" autocomplete="off"></div>
        <div class="dialog-actions"><button class="btn btn-ghost" value="cancel">Annuler</button><button class="btn btn-danger" value="ok" disabled>Supprimer définitivement</button></div>
    </form>`;
document.body.append(dialog);
const input = dialog.querySelector('#dlg-confirm');
const okBtn = dialog.querySelector('[value="ok"]');
const cancelBtn = dialog.querySelector('[value="cancel"]');
input.addEventListener('input', () => { okBtn.disabled = input.value.trim().toUpperCase() !== 'SUPPRIMER'; });

// Résout true (Supprimer) ou false (Annuler, Échap) : on écoute les boutons eux-mêmes
const askConfirmation = () => new Promise((resolve) => {
    const done = (value) => (event) => {
        event?.preventDefault();
        if (dialog.open) dialog.close();
        resolve(value);
    };
    okBtn.onclick = done(true);
    cancelBtn.onclick = done(false);
    dialog.oncancel = done(false);
    dialog.showModal();
});

// 1er appel sans confirmation : le serveur renvoie ce qui sera supprimé (409 CONFIRMATION_REQUIRED)
// Renvoie true si le client a été supprimé
export async function deleteClient(id) {
    let summary;
    try {
        await api(`/admin/clients/${id}`, { method: 'DELETE', body: {} });
        return true;
    } catch (err) {
        if (err.body.code !== 'CONFIRMATION_REQUIRED') throw err;
        summary = err.body;
    }

    const { client, nb_comptes: nb, totalBalance } = summary;
    dialog.querySelector('#dlg-title').innerHTML = `Supprimer ${esc(client.firstname)} ${esc(client.lastname)} ?`;
    dialog.querySelector('#dlg-text').textContent =
        `Seront supprimés : le profil, ${nb} compte${nb > 1 ? 's' : ''} bancaire${nb > 1 ? 's' : ''} (${money(totalBalance)}). Cette action est définitive.`;
    input.value = '';
    okBtn.disabled = true;

    if (!(await askConfirmation())) return false;

    await api(`/admin/clients/${id}`, { method: 'DELETE', body: { confirm: true } });
    return true;
}

export const setStatut = (id, statut) => api(`/admin/comptes/${id}/statut`, { method: 'PATCH', body: { statut } });

// Pastille et bouton d'un compte selon son statut
export const statutPill = (statut) => `<span class="pill ${statut === 'bloque' ? 'ko' : 'ok'}">${statut === 'bloque' ? 'Bloqué' : 'Actif'}</span>`;
export const toggleButton = (c) => c.statut === 'bloque'
    ? `<button class="btn sm btn-primary" type="button" data-toggle="${c.id}" data-statut="actif">Débloquer</button>`
    : `<button class="btn sm btn-danger-soft" type="button" data-toggle="${c.id}" data-statut="bloque">Bloquer</button>`;
