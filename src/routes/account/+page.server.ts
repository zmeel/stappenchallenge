import { fail } from '@sveltejs/kit';
import { requireUser } from '#lib/server/auth/guards.ts';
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
	changePassword: async ({ locals, request }) => {
		const user = requireUser(locals);
		const parsed = changePasswordSchema.safeParse(formToObject(await request.formData()));
		if (!parsed.success) return fail(400, { errors: fieldErrors(parsed.error) });
		const { currentPassword, newPassword } = parsed.data;
		const result = await changePassword(user.id, currentPassword, newPassword);
		if (!result.ok) return fail(400, { errors: errorFor('currentPassword', result.error) });
		return { passwordChanged: true };
	}
};
