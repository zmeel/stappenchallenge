import { error, fail } from '@sveltejs/kit';
import { addDays, datesBetween, todayIso } from '$lib/shared/dates';
import { requireUser } from '$lib/server/auth/guards';
import { rankParticipants, rankTeams, recentStepsOfTeam } from '$lib/server/services/leaderboard';
import { renameTeam } from '$lib/server/services/teams';
import { fieldErrors, formToObject, teamNameSchema } from '$lib/server/validation';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const user = requireUser(locals);
	const teamId = Number(params.id);
	const standings = rankTeams();
	const position = standings.findIndex((team) => team.id === teamId);
	if (position === -1) error(404, 'Dit team bestaat niet');
	const today = todayIso();
	return {
		team: standings[position],
		rank: position + 1,
		teamCount: standings.length,
		isMember: user.teamId === teamId,
		members: rankParticipants(teamId),
		recentDates: datesBetween(addDays(today, -6), today),
		recentSteps: Object.fromEntries(recentStepsOfTeam(teamId))
	};
};

export const actions: Actions = {
	rename: async ({ locals, params, request }) => {
		const user = requireUser(locals);
		const form = formToObject(await request.formData());
		const parsed = teamNameSchema.safeParse(form);
		if (!parsed.success)
			return fail(400, { name: form.name, error: fieldErrors(parsed.error).name });
		const result = renameTeam(user.id, Number(params.id), parsed.data.name);
		if (!result.ok) return fail(400, { name: form.name, error: result.error });
		return { renamed: true };
	}
};
