import { requireUser } from '../api.js';
import { setupProfileForm } from '../profile-form.js';
import { $, initials, setupLogout, showLoadError, showMessage } from '../ui.js';

setupLogout();

try {
    const user = await requireUser();
    $('#avatar').textContent = initials(user.firstname, user.lastname);

    setupProfileForm($('#profile'), $('#msg'), user, {
        endpoint: '/auth/me',
        onSaved: (saved) => {
            $('#avatar').textContent = initials(saved.firstname, saved.lastname);
            showMessage($('#msg'), 'success', 'Profil enregistré.', 'Vos informations sont à jour.');
        },
    });
} catch (err) {
    showLoadError(err);
}
