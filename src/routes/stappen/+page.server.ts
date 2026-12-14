import { requireTeamMember } from '$lib/server/auth/guards';
import { getSettings } from '$lib/server/services/settings';
import { getStepsByDate } from '$lib/server/services/steps';
import { getTeam } from '$lib/server/services/teams';
import { buildCalendar } from '$lib/shared/calendar';
import { todayIso } from '$lib/shared/dates';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	const user = requireTeamMember(locals);
	const settings = getSettings();
	return {
		weeks: buildCalendar(settings, todayIso()),
		steps: getStepsByDate(user.id),
		entryLocked: settings.entryLocked,
		teamName: getTeam(user.teamId)?.name ?? ''
	};
};
