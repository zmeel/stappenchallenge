import { fail, redirect } from '@sveltejs/kit';
import { requireUser } from '#lib/server/auth/guards.ts';
import { getActiveChallenge } from '#lib/server/services/challenges.ts';
import { joinTeam, listTeamsWithMembers } from '#lib/server/services/teams.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	const user = requireUser(locals);
	if (user.teamId !== null) redirect(303, `/teams/${user.teamId}`);
	const challenge = getActiveChallenge();
	return {
		challengeName: challenge.name,
		teams: listTeamsWithMembers(challenge.id),
		maxTeamSize: challenge.maxTeamSize
	};
};

export const actions: Actions = {
	default: async ({ locals, request }) => {
		const user = requireUser(locals);
		const teamId = Number((await request.formData()).get('teamId'));
		if (!Number.isInteger(teamId) || teamId <= 0)
			return fail(400, { error: 'Kies eerst een team' });
		const result = joinTeam(user.id, teamId);
		if (!result.ok) return fail(400, { error: result.error });
		redirect(303, '/stappen?welkom=1');
	}
};
