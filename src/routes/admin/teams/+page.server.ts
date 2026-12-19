import { fail } from '@sveltejs/kit';
import { requireAdmin } from '#lib/server/auth/guards.ts';
import { getActiveChallenge } from '#lib/server/services/challenges.ts';
import { createNextTeam, deleteTeam, listTeamsWithMembers } from '#lib/server/services/teams.ts';
import type { Actions, PageServerLoad } from './$types';

const MAX_TEAMS_PER_REQUEST = 20;

export const load: PageServerLoad = ({ locals }) => {
	requireAdmin(locals);
	const challenge = getActiveChallenge();
	return {
		challengeName: challenge.name,
		teams: listTeamsWithMembers(challenge.id),
		maxTeamSize: challenge.maxTeamSize
	};
};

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
