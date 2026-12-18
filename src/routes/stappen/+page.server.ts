import { requireTeamMember } from '#lib/server/auth/guards.ts';
import { getActiveChallenge } from '#lib/server/services/challenges.ts';
import { getStepsByDate } from '#lib/server/services/steps.ts';
import { getTeam } from '#lib/server/services/teams.ts';
import { buildCalendar } from '#lib/shared/calendar.ts';
import { todayIso } from '#lib/shared/dates.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	const user = requireTeamMember(locals);
	const challenge = getActiveChallenge();
	return {
		challengeName: challenge.name,
		weeks: buildCalendar(challenge, todayIso()),
		steps: getStepsByDate(user.id),
		entryLocked: challenge.entryLocked,
		teamName: getTeam(user.teamId)?.name ?? ''
	};
};
