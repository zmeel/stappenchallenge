import { error, redirect } from '@sveltejs/kit';
import type { Handle, ServerInit } from '@sveltejs/kit/hooks';

import {
	deleteSessionCookie,
	SESSION_COOKIE,
	setSessionCookie,
	validateSession
} from '#lib/server/auth/session.ts';
import { rejectCrossSiteForm } from '#lib/server/csrf.ts';

const PUBLIC_PATHS = ['/inloggen', '/registreren'];
// The Content-Security-Policy itself is set by SvelteKit (`csp` in vite.config.ts).
const SECURITY_HEADERS = {
	'X-Content-Type-Options': 'nosniff',
	'X-Frame-Options': 'DENY',
	// Not 'no-referrer': browsers then send `Origin: null` and the CSRF check would refuse forms.
	'Referrer-Policy': 'same-origin'
};

export const init: ServerInit = () => {
	// Logged at start-up so a wrong ORIGIN in .env is easy to spot in `docker compose logs`.
	console.log(`Stap verwacht bezoekers op: ${process.env.ORIGIN ?? '(ORIGIN niet ingesteld)'}`);
};

export const handle: Handle = async ({ event, resolve }) => {
	const rejection = rejectCrossSiteForm(event.request, event.url.origin);
	if (rejection) return rejection;
	event.locals.user = loadUserFromCookie(event.cookies);
	guardRoute(event.url.pathname, event.locals.user);
	const response = await resolve(event);
	for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.headers.set(name, value);
	return response;
};

/**
 * Central safety net on top of the guards in each load and action, so a forgotten
 * requireAdmin() can never leak admin data (also not via `__data.json`).
 */
function guardRoute(pathname: string, user: App.Locals['user']): void {
	const isPublic = PUBLIC_PATHS.some((path) => pathname.startsWith(path));
	if (!user && !isPublic && !pathname.startsWith('/api')) redirect(303, '/inloggen');
	if (isAdminPath(pathname) && !user?.isAdmin) {
		error(403, 'Alleen beheerders hebben toegang tot deze pagina');
	}
}

function isAdminPath(pathname: string): boolean {
	return pathname === '/admin' || pathname.startsWith('/admin/');
}

function loadUserFromCookie(cookies: Parameters<Handle>[0]['event']['cookies']) {
	const token = cookies.get(SESSION_COOKIE);
	if (!token) return null;
	const session = validateSession(token);
	if (!session) {
		deleteSessionCookie(cookies);
		return null;
	}
	setSessionCookie(cookies, token, session.expiresAt);
	return session.user;
}
