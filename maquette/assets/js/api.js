// Client de l'API KampusBank : même origine, cookie de session httpOnly,
// jeton CSRF envoyé dans l'en-tête x-csrf-token pour POST / PATCH / DELETE.

let csrfToken = null;

export class ApiError extends Error {
    constructor(status, body) {
        super(body?.message || 'Le serveur ne répond pas, réessayez.');
        this.status = status;
        this.errors = body?.errors ?? {};
        this.body = body ?? {};
    }
}

async function getCsrfToken() {
    if (!csrfToken) {
        const res = await fetch('/api/csrf-token', { credentials: 'same-origin' });
        csrfToken = (await res.json()).csrfToken;
    }
    return csrfToken;
}

export async function api(path, { method = 'GET', body, retry = true } = {}) {
    const headers = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (method !== 'GET') headers['x-csrf-token'] = await getCsrfToken();

    let res;
    try {
        res = await fetch('/api' + path, {
            method,
            headers,
            credentials: 'same-origin',
            body: body === undefined ? undefined : JSON.stringify(body),
        });
    } catch {
        throw new ApiError(0, { message: 'Impossible de joindre le serveur. Est-il démarré ?' });
    }

    const data = res.status === 204 ? null : await res.json().catch(() => null);

    // Connexion / inscription : nouvelle session, donc nouveau jeton
    if (data?.csrfToken) csrfToken = data.csrfToken;

    if (!res.ok) {
        // Session expirée entre-temps : on reprend un jeton et on rejoue une fois
        if (res.status === 403 && data?.message === 'Jeton CSRF invalide' && retry) {
            csrfToken = null;
            return api(path, { method, body, retry: false });
        }
        throw new ApiError(res.status, data);
    }
    return data;
}

// Garde des pages protégées : renvoie l'utilisateur connecté ou redirige
export async function requireUser({ admin = false } = {}) {
    try {
        const { user } = await api('/auth/me');
        if (admin && !user.admin) {
            location.replace('admin-connexion.html?refus');
            return new Promise(() => {});
        }
        if (!admin && user.admin) {
            location.replace('admin.html');
            return new Promise(() => {});
        }
        return user;
    } catch (err) {
        if (err.status === 401) {
            location.replace(admin ? 'admin-connexion.html' : 'connexion.html?expire');
            return new Promise(() => {});
        }
        throw err;
    }
}
