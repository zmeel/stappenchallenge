import { fail, redirect } from '@sveltejs/kit';
import { createSession, setSessionCookie } from '#lib/server/auth/session.ts';
import { clientAddressOf, recordLoginAttempt } from '#lib/server/services/loginLog.ts';
import { authenticate } from '#lib/server/services/users.ts';
import { errorFor, fieldErrors, formToObject, loginSchema } from '#lib/server/validation.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/');
};

function wrongLogin(email: string | undefined) {
	return fail(400, { email, errors: errorFor('form', 'E-mailadres of wachtwoord klopt niet') });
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
		const user = await authenticate(parsed.data.email, parsed.data.password);
		recordLoginAttempt(user ? 'gelukt' : 'mislukt', parsed.data.email, address);
		if (!user) return wrongLogin(form.email);
		const { token, expiresAt } = createSession(user.id);
		setSessionCookie(cookies, token, expiresAt);
		redirect(303, '/');
	}
};
