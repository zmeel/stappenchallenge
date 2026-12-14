import { redirect, type Handle } from '@sveltejs/kit';
import {
	deleteSessionCookie,
	SESSION_COOKIE,
	setSessionCookie,
	validateSession
} from '$lib/server/auth/session';

const PUBLIC_PATHS = ['/inloggen', '/registreren'];

export const handle: Handle = async ({ event, resolve }) => {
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
