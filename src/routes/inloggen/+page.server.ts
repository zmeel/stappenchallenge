import { fail, redirect } from '@sveltejs/kit';
import { createSession, setSessionCookie } from '$lib/server/auth/session';
import { authenticate } from '$lib/server/services/users';
import { errorFor, fieldErrors, formToObject, loginSchema } from '$lib/server/validation';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/');
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const form = formToObject(await request.formData());
		const parsed = loginSchema.safeParse(form);
		if (!parsed.success) return fail(400, { email: form.email, errors: fieldErrors(parsed.error) });
		const user = await authenticate(parsed.data.email, parsed.data.password);
		if (!user) {
			return fail(400, {
				email: form.email,
				errors: errorFor('form', 'E-mailadres of wachtwoord klopt niet')
			});
		}
		const { token, expiresAt } = createSession(user.id);
		setSessionCookie(cookies, token, expiresAt);
		redirect(303, '/');
	}
};
