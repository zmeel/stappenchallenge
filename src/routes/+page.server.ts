import { requireUser } from '$lib/server/auth/guards';
import { rankParticipants, rankTeams } from '$lib/server/services/leaderboard';
import { getSettings } from '$lib/server/services/settings';
import { getStepsByDate } from '$lib/server/services/steps';
import { datesBetween, todayIso } from '$lib/shared/dates';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	const user = requireUser(locals);
	const settings = getSettings();
	const datesSoFar = editableDatesSoFar(settings.startDate, settings.endDate);
	const mySteps = getStepsByDate(user.id);
	const participants = rankParticipants();
	return {
		challenge: { startDate: settings.startDate, endDate: settings.endDate, today: todayIso() },
		teams: rankTeams(),
		myTotal: participants.find((participant) => participant.id === user.id)?.totalSteps ?? 0,
		myRank: participants.findIndex((participant) => participant.id === user.id) + 1,
		participantCount: participants.length,
		missingDays: datesSoFar.filter((date) => mySteps[date] === undefined).length
	};
};

function editableDatesSoFar(startDate: string, endDate: string): string[] {
	const today = todayIso();
	const lastDate = endDate < today ? endDate : today;
	return startDate > lastDate ? [] : datesBetween(startDate, lastDate);
}
