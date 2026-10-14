import { api, requireUser } from '../api.js';
import { setupProfileForm } from '../profile-form.js';
import { $, params, setFlash, setupLogout, showLoadError } from '../ui.js';

setupLogout();

const id = Number(params.get('id'));
const back = `admin-client.html?id=${id}`;
$('#back').href = back;
$('#cancel').href = back;

try {
    await requireUser({ admin: true });
    const { client } = await api(`/admin/clients/${id}`);
    $('#title').textContent = `Modifier ${client.firstname} ${client.lastname}`;
    $('#back').textContent = `← ${client.firstname} ${client.lastname}`;

    setupProfileForm($('#profile'), $('#msg'), client, {
        endpoint: `/admin/clients/${id}`,
        onSaved: () => {
            setFlash('success', 'Client modifié.', 'Les informations ont été enregistrées.');
            location.href = back;
        },
    });
} catch (err) {
    showLoadError(err);
}
