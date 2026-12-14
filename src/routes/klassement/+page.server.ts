import { rankParticipants, rankTeams } from '$lib/server/services/leaderboard';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	teams: rankTeams(),
	participants: rankParticipants()
});
