import { fail, redirect } from '@sveltejs/kit';
import { createSession, setSessionCookie } from '#lib/server/auth/session.ts';
import { clientAddressOf } from '#lib/server/services/loginLog.ts';
import {
	isRegistrationBlocked,
	recordFailedRegistration,
	TOO_MANY_ATTEMPTS
} from '#lib/server/services/rateLimit.ts';
import { adminSetupCode } from '#lib/server/services/settings.ts';
import { isFirstUser, registerUser } from '#lib/server/services/users.ts';
import { errorFor, fieldErrors, formToObject, registerSchema } from '#lib/server/validation.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/');
	return { isFirstUser: isFirstUser(), adminSetupConfigured: adminSetupCode() !== null };
};

export const actions: Actions = {
	default: async ({ request, cookies, getClientAddress }) => {
		const form = formToObject(await request.formData());
		const values = { name: form.name, email: form.email, inviteCode: form.inviteCode };
		const address = clientAddressOf(getClientAddress);
		if (isRegistrationBlocked(address)) {
			return fail(429, { values, errors: errorFor('form', TOO_MANY_ATTEMPTS) });
		}
		const parsed = registerSchema.safeParse(form);
		if (!parsed.success) return fail(400, { values, errors: fieldErrors(parsed.error) });
		const result = await registerUser(parsed.data);
		if (!result.ok) {
			recordFailedRegistration(address);
			return fail(400, { values, errors: errorFor('form', result.error) });
		}
		const { token, expiresAt } = createSession(result.value.id);
		setSessionCookie(cookies, token, expiresAt);
		redirect(303, result.value.isAdmin ? '/admin' : '/team-kiezen');
	}
};
