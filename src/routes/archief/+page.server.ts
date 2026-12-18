import type { Challenge } from '#lib/server/db/schema.ts';
import { listArchivedChallenges } from '#lib/server/services/challenges.ts';
import { rankParticipants, rankTeams } from '#lib/server/services/leaderboard.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	challenges: listArchivedChallenges().map(summarize)
});

function summarize(challenge: Challenge) {
	const teams = rankTeams(challenge);
	return {
		id: challenge.id,
		name: challenge.name,
		startDate: challenge.startDate,
		endDate: challenge.endDate,
		winner: teams[0] ?? null,
		totalSteps: teams.reduce((sum, team) => sum + team.totalSteps, 0),
		participantCount: rankParticipants(challenge).length
	};
}
