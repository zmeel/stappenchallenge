import { error, fail } from '@sveltejs/kit';
import { requireUser } from '#lib/server/auth/guards.ts';
import type { Challenge } from '#lib/server/db/schema.ts';
import { getChallenge, isActiveChallenge } from '#lib/server/services/challenges.ts';
import {
	rankParticipants,
	rankTeams,
	recentChallengeDates,
	stepsOfMembers
} from '#lib/server/services/leaderboard.ts';
import { getTeam, renameTeam } from '#lib/server/services/teams.ts';
import { fieldErrors, formToObject, teamNameSchema } from '#lib/server/validation.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const user = requireUser(locals);
	const team = getTeam(Number(params.id));
	const challenge = team && getChallenge(team.challengeId);
	if (!team || !challenge) error(404, 'Dit team bestaat niet');
	const isActive = isActiveChallenge(challenge);
	return {
		...teamOverview(team.id, challenge),
		challenge: { id: challenge.id, name: challenge.name, isActive },
		isMember: isActive && user.teamId === team.id
	};
};

function teamOverview(teamId: number, challenge: Challenge) {
	const standings = rankTeams(challenge);
	const position = standings.findIndex((standing) => standing.id === teamId);
	const members = rankParticipants(challenge, teamId);
	const recentDates = recentChallengeDates(challenge);
	const recentSteps = stepsOfMembers(
		members.map((member) => member.id),
		recentDates
	);
	return {
		team: standings[position],
		rank: position + 1,
		teamCount: standings.length,
		members,
		recentDates,
		recentSteps: Object.fromEntries(recentSteps)
	};
}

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
