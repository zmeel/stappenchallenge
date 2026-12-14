import { fail } from '@sveltejs/kit';
import { requireAdmin } from '$lib/server/auth/guards';
import { getSettings } from '$lib/server/services/settings';
import { createNextTeam, deleteTeam, listTeamsWithMembers } from '$lib/server/services/teams';
import type { Actions, PageServerLoad } from './$types';

const MAX_TEAMS_PER_REQUEST = 20;

export const load: PageServerLoad = () => ({
	teams: listTeamsWithMembers(),
	maxTeamSize: getSettings().maxTeamSize
});

export const actions: Actions = {
	create: async ({ locals, request }) => {
		requireAdmin(locals);
		const count = Number((await request.formData()).get('count') ?? 1);
		if (!Number.isInteger(count) || count < 1 || count > MAX_TEAMS_PER_REQUEST) {
			return fail(400, { error: `Kies een aantal tussen 1 en ${MAX_TEAMS_PER_REQUEST}` });
		}
		const created = Array.from({ length: count }, () => createNextTeam().name);
		return { created };
	},
	delete: async ({ locals, request }) => {
		requireAdmin(locals);
		const result = deleteTeam(Number((await request.formData()).get('teamId')));
		if (!result.ok) return fail(400, { error: result.error });
		return { deleted: true };
	}
};
