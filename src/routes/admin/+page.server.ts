import { fail } from '@sveltejs/kit';
import { requireAdmin } from '$lib/server/auth/guards';
import { generateInviteCode, getSettings, updateSettings } from '$lib/server/services/settings';
import { fieldErrors, formToObject, settingsSchema } from '$lib/server/validation';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => ({
	settings: getSettings(),
	registrationUrl: `${url.origin}/registreren`
});

export const actions: Actions = {
	save: async ({ locals, request }) => {
		requireAdmin(locals);
		const form = formToObject(await request.formData());
		const parsed = settingsSchema.safeParse(form);
		if (!parsed.success) return fail(400, { errors: fieldErrors(parsed.error) });
		updateSettings(parsed.data);
		return { saved: true };
	},
	newInviteCode: ({ locals }) => {
		requireAdmin(locals);
		updateSettings({ ...getSettings(), inviteCode: generateInviteCode() });
		return { newCode: true };
	}
};
