import { fail } from '@sveltejs/kit';
import { requireUser } from '#lib/server/auth/guards.ts';
import { createSession, setSessionCookie } from '#lib/server/auth/session.ts';
import { changePassword } from '#lib/server/services/users.ts';
import {
	changePasswordSchema,
	errorFor,
	fieldErrors,
	formToObject
} from '#lib/server/validation.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	requireUser(locals);
};

export const actions: Actions = {
	changePassword: async ({ locals, request, cookies }) => {
		const user = requireUser(locals);
		const parsed = changePasswordSchema.safeParse(formToObject(await request.formData()));
		if (!parsed.success) return fail(400, { errors: fieldErrors(parsed.error) });
		const { currentPassword, newPassword } = parsed.data;
		const result = await changePassword(user.id, currentPassword, newPassword);
		if (!result.ok) return fail(400, { errors: errorFor('currentPassword', result.error) });
		// Changing the password ends every session, so this device gets a fresh one.
		const { token, expiresAt } = createSession(user.id);
		setSessionCookie(cookies, token, expiresAt);
		return { passwordChanged: true };
	}
};
