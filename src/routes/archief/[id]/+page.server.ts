import { error, redirect } from '@sveltejs/kit';
import { getChallenge, isActiveChallenge } from '$lib/server/services/challenges';
import { rankParticipants, rankTeams } from '$lib/server/services/leaderboard';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const challenge = getChallenge(Number(params.id));
	if (!challenge) error(404, 'Deze challenge bestaat niet');
	if (isActiveChallenge(challenge)) redirect(303, '/klassement');
	return {
		challenge,
		teams: rankTeams(challenge),
		participants: rankParticipants(challenge)
	};
};
