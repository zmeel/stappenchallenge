import { redirect, type Handle, type ServerInit } from '@sveltejs/kit';
import {
	deleteSessionCookie,
	SESSION_COOKIE,
	setSessionCookie,
	validateSession
} from '$lib/server/auth/session';
import { rejectCrossSiteForm } from '$lib/server/csrf';

const PUBLIC_PATHS = ['/inloggen', '/registreren'];

export const init: ServerInit = () => {
	// Logged at start-up so a wrong ORIGIN in .env is easy to spot in `docker compose logs`.
	console.log(`Stap verwacht bezoekers op: ${process.env.ORIGIN ?? '(ORIGIN niet ingesteld)'}`);
};

export const handle: Handle = async ({ event, resolve }) => {
	const rejection = rejectCrossSiteForm(event.request, event.url.origin);
	if (rejection) return rejection;
	event.locals.user = loadUserFromCookie(event.cookies);
	const isPublic = PUBLIC_PATHS.some((path) => event.url.pathname.startsWith(path));
	if (!event.locals.user && !isPublic && !event.url.pathname.startsWith('/api')) {
		redirect(303, '/inloggen');
	}
	return resolve(event);
};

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
