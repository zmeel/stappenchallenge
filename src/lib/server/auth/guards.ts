import { error, redirect } from '@sveltejs/kit';
import type { SessionUser } from './session';

type LocalsWithUser = { user: SessionUser | null };

export function requireUser(locals: LocalsWithUser): SessionUser {
	if (!locals.user) redirect(303, '/inloggen');
	return locals.user;
}

export function requireAdmin(locals: LocalsWithUser): SessionUser {
	const user = requireUser(locals);
	if (!user.isAdmin) error(403, 'Alleen beheerders hebben toegang tot deze pagina');
	return user;
}

/** Participants without a team are sent to the team picker first. */
export function requireTeamMember(locals: LocalsWithUser): SessionUser & { teamId: number } {
	const user = requireUser(locals);
	if (user.teamId === null) redirect(303, '/team-kiezen');
	return { ...user, teamId: user.teamId };
}
