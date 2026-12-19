import { fail } from '@sveltejs/kit';
import { requireAdmin } from '#lib/server/auth/guards.ts';
import { getActiveChallenge } from '#lib/server/services/challenges.ts';
import { assignUserToTeam, listTeamsWithMemberCount } from '#lib/server/services/teams.ts';
import { listUsersWithTeam, resetPassword, setAdminRole } from '#lib/server/services/users.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	requireAdmin(locals);
	const challenge = getActiveChallenge();
	return {
		challengeName: challenge.name,
		users: listUsersWithTeam(challenge.id),
		teams: listTeamsWithMemberCount(challenge.id)
	};
};

async function readUserId(request: Request) {
	const formData = await request.formData();
	return { formData, userId: Number(formData.get('userId')) };
}

export const actions: Actions = {
	moveTeam: async ({ locals, request }) => {
		requireAdmin(locals);
		const { formData, userId } = await readUserId(request);
		const teamValue = String(formData.get('teamId') ?? '');
		const result = assignUserToTeam(userId, teamValue === '' ? null : Number(teamValue));
		if (!result.ok) return fail(400, { userId, error: result.error });
		return { userId, message: 'Team bijgewerkt' };
	},
	resetPassword: async ({ locals, request }) => {
		requireAdmin(locals);
		const { userId } = await readUserId(request);
		return { userId, temporaryPassword: await resetPassword(userId) };
	},
	toggleAdmin: async ({ locals, request }) => {
		const admin = requireAdmin(locals);
		const { formData, userId } = await readUserId(request);
		const result = setAdminRole(admin.id, userId, formData.get('makeAdmin') === 'true');
		if (!result.ok) return fail(400, { userId, error: result.error });
		return { userId, message: 'Rol bijgewerkt' };
	}
};
