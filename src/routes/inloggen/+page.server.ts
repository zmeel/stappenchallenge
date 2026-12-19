import { fail, redirect } from '@sveltejs/kit';
import { createSession, setSessionCookie } from '#lib/server/auth/session.ts';
import { clientAddressOf, recordLoginAttempt } from '#lib/server/services/loginLog.ts';
import {
	isLoginBlocked,
	recordFailedLogin,
	recordSuccessfulLogin,
	TOO_MANY_ATTEMPTS
} from '#lib/server/services/rateLimit.ts';
import { authenticate } from '#lib/server/services/users.ts';
import { errorFor, fieldErrors, formToObject, loginSchema } from '#lib/server/validation.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/');
};

function wrongLogin(email: string | undefined) {
	return fail(400, { email, errors: errorFor('form', 'E-mailadres of wachtwoord klopt niet') });
}

function tooManyAttempts(email: string | undefined) {
	return fail(429, { email, errors: errorFor('form', TOO_MANY_ATTEMPTS) });
}

/** Checks the password unless this address or account is blocked for now. */
async function attemptLogin(email: string, password: string, address: string) {
	if (isLoginBlocked(address, email)) return 'blocked' as const;
	const user = await authenticate(email, password);
	recordLoginAttempt(user ? 'gelukt' : 'mislukt', email, address);
	if (user) recordSuccessfulLogin(email);
	else recordFailedLogin(address, email);
	return user;
}

export const actions: Actions = {
	default: async ({ request, cookies, getClientAddress }) => {
		const form = formToObject(await request.formData());
		const address = clientAddressOf(getClientAddress);
		const parsed = loginSchema.safeParse(form);
		if (!parsed.success) {
			recordLoginAttempt('mislukt', form.email ?? '', address);
			return fail(400, { email: form.email, errors: fieldErrors(parsed.error) });
		}
		const user = await attemptLogin(parsed.data.email, parsed.data.password, address);
		if (user === 'blocked') return tooManyAttempts(form.email);
		if (!user) return wrongLogin(form.email);
		const { token, expiresAt } = createSession(user.id);
		setSessionCookie(cookies, token, expiresAt);
		redirect(303, '/');
	}
};
