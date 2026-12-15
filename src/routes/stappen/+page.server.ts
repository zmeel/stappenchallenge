import { requireTeamMember } from '$lib/server/auth/guards';
import { getActiveChallenge } from '$lib/server/services/challenges';
import { getStepsByDate } from '$lib/server/services/steps';
import { getTeam } from '$lib/server/services/teams';
import { buildCalendar } from '$lib/shared/calendar';
import { todayIso } from '$lib/shared/dates';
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
