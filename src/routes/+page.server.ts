import { requireUser } from '#lib/server/auth/guards.ts';
import { getActiveChallenge } from '#lib/server/services/challenges.ts';
import { rankParticipants, rankTeams } from '#lib/server/services/leaderboard.ts';
import { getStepsByDate } from '#lib/server/services/steps.ts';
import { datesBetween, todayIso } from '#lib/shared/dates.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	const user = requireUser(locals);
	const challenge = getActiveChallenge();
	const mySteps = getStepsByDate(user.id);
	const participants = rankParticipants(challenge);
	const myPosition = participants.findIndex((participant) => participant.id === user.id);
	return {
		challenge: { ...challenge, today: todayIso() },
		teams: rankTeams(challenge),
		myTotal: participants[myPosition]?.totalSteps ?? 0,
		myRank: myPosition + 1,
		participantCount: participants.length,
		missingDays: datesSoFar(challenge).filter((date) => mySteps[date] === undefined).length
	};
};

function datesSoFar({ startDate, endDate }: { startDate: string; endDate: string }): string[] {
	const today = todayIso();
	const lastDate = endDate < today ? endDate : today;
	return startDate > lastDate ? [] : datesBetween(startDate, lastDate);
}
