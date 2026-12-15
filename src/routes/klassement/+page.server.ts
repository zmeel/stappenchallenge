import { getActiveChallenge, listArchivedChallenges } from '$lib/server/services/challenges';
import { rankParticipants, rankTeams } from '$lib/server/services/leaderboard';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	const challenge = getActiveChallenge();
	return {
		challengeName: challenge.name,
		teams: rankTeams(challenge),
		participants: rankParticipants(challenge),
		hasArchive: listArchivedChallenges().length > 0
	};
};
