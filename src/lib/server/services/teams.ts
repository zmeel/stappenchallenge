import { and, asc, count, eq, sql } from 'drizzle-orm';
import { failure, success, type Result } from '#lib/shared/result.ts';
import { db } from '../db';
import { teamMembers, teams, users, type Team } from '../db/schema';
import { getActiveChallenge, getChallenge } from './challenges';

export type TeamWithMemberCount = Team & { memberCount: number };
export type TeamWithMembers = TeamWithMemberCount & { members: { id: number; name: string }[] };

export function listTeamsWithMemberCount(challengeId: number): TeamWithMemberCount[] {
	return db
		.select({
			id: teams.id,
			challengeId: teams.challengeId,
			name: teams.name,
			createdAt: teams.createdAt,
			memberCount: count(teamMembers.userId)
		})
		.from(teams)
		.leftJoin(teamMembers, eq(teamMembers.teamId, teams.id))
		.where(eq(teams.challengeId, challengeId))
		.groupBy(teams.id)
		.orderBy(asc(teams.id))
		.all();
}

export function listTeamsWithMembers(challengeId: number): TeamWithMembers[] {
	const members = db
		.select({ id: users.id, name: users.name, teamId: teamMembers.teamId })
		.from(teamMembers)
		.innerJoin(users, eq(users.id, teamMembers.userId))
		.where(eq(teamMembers.challengeId, challengeId))
		.orderBy(asc(users.name))
		.all();
	return listTeamsWithMemberCount(challengeId).map((team) => ({
		...team,
		members: members.filter((member) => member.teamId === team.id)
	}));
}

export function getTeam(teamId: number): Team | undefined {
	return db.select().from(teams).where(eq(teams.id, teamId)).get();
}

/** The participant's team in the active challenge, or null. */
export function currentTeamIdOf(userId: number): number | null {
	const membership = db
		.select({ teamId: teamMembers.teamId })
		.from(teamMembers)
		.where(
			and(eq(teamMembers.userId, userId), eq(teamMembers.challengeId, getActiveChallenge().id))
		)
		.get();
	return membership?.teamId ?? null;
}

/** Creates "Team N" in the active challenge, where N is one higher than the highest in use. */
export function createNextTeam(): Team {
	const challengeId = getActiveChallenge().id;
	const name = `Team ${highestTeamNumber(challengeId) + 1}`;
	return db.insert(teams).values({ challengeId, name }).returning().get();
}

export function deleteTeam(teamId: number): Result {
	if (countMembers(teamId) > 0) return failure('Alleen lege teams kunnen worden verwijderd');
	db.delete(teams).where(eq(teams.id, teamId)).run();
	return success();
}

/** A participant joins once per challenge; switching teams afterwards is an admin action. */
export function joinTeam(userId: number, teamId: number): Result {
	return db.transaction(() => {
		if (currentTeamIdOf(userId) !== null) return failure('Je zit al in een team');
		const capacityError = checkCapacity(teamId);
		if (capacityError) return failure(capacityError);
		addMember(userId, teamId);
		return success();
	});
}

/** Admin action in the active challenge: move a participant, or remove them (teamId = null). */
export function assignUserToTeam(userId: number, teamId: number | null): Result {
	if (teamId === currentTeamIdOf(userId)) return success();
	if (teamId !== null) {
		const capacityError = checkCapacity(teamId);
		if (capacityError) return failure(capacityError);
	}
	const challengeId = getActiveChallenge().id;
	db.delete(teamMembers)
		.where(and(eq(teamMembers.userId, userId), eq(teamMembers.challengeId, challengeId)))
		.run();
	if (teamId !== null) addMember(userId, teamId);
	return success();
}

export function renameTeam(userId: number, teamId: number, newName: string): Result {
	const team = getTeam(teamId);
	if (!team || team.challengeId !== getActiveChallenge().id) {
		return failure('Teams van eerdere challenges kunnen niet meer worden aangepast');
	}
	if (currentTeamIdOf(userId) !== teamId)
		return failure('Alleen teamleden kunnen de naam wijzigen');
	const name = newName.trim();
	if (isNameTaken(team.challengeId, name, teamId)) return failure('Deze teamnaam is al in gebruik');
	db.update(teams).set({ name }).where(eq(teams.id, teamId)).run();
	return success();
}

function addMember(userId: number, teamId: number): void {
	db.insert(teamMembers).values({ challengeId: getActiveChallenge().id, userId, teamId }).run();
}

/** Returns why nobody can join this team right now, or null when there's room. */
function checkCapacity(teamId: number): string | null {
	const team = getTeam(teamId);
	const challenge = team && getChallenge(team.challengeId);
	if (!team || !challenge || challenge.id !== getActiveChallenge().id) {
		return 'Dit team bestaat niet';
	}
	if (countMembers(teamId) >= challenge.maxTeamSize) return 'Dit team is al vol';
	return null;
}

function countMembers(teamId: number): number {
	const row = db
		.select({ total: count() })
		.from(teamMembers)
		.where(eq(teamMembers.teamId, teamId))
		.get();
	return row?.total ?? 0;
}

function isNameTaken(challengeId: number, name: string, exceptTeamId: number): boolean {
	const match = db
		.select({ id: teams.id })
		.from(teams)
		.where(and(eq(teams.challengeId, challengeId), sql`lower(${teams.name}) = lower(${name})`))
		.get();
	return match !== undefined && match.id !== exceptTeamId;
}

function highestTeamNumber(challengeId: number): number {
	const numbers = db
		.select({ name: teams.name })
		.from(teams)
		.where(eq(teams.challengeId, challengeId))
		.all()
		.map((team) => parseTeamNumber(team.name));
	return Math.max(0, ...numbers);
}

function parseTeamNumber(name: string): number {
	const match = name.match(/^Team (\d+)$/);
	return match ? Number(match[1]) : 0;
}
