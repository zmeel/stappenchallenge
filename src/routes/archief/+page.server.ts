import type { Challenge } from '$lib/server/db/schema';
import { listArchivedChallenges } from '$lib/server/services/challenges';
import { rankParticipants, rankTeams } from '$lib/server/services/leaderboard';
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
