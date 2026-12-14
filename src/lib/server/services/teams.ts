import { asc, count, eq, sql } from 'drizzle-orm';
import { failure, success, type Result } from '$lib/shared/result';
import { db } from '../db';
import { teams, users, type Team } from '../db/schema';
import { getSettings } from './settings';

export type TeamWithMemberCount = Team & { memberCount: number };

const TEAM_NAME_PREFIX = 'Team ';

export function listTeamsWithMemberCount(): TeamWithMemberCount[] {
	return db
		.select({
			id: teams.id,
			name: teams.name,
			createdAt: teams.createdAt,
			memberCount: count(users.id)
		})
		.from(teams)
		.leftJoin(users, eq(users.teamId, teams.id))
		.groupBy(teams.id)
		.orderBy(asc(teams.id))
		.all();
}

export function getTeam(teamId: number): Team | undefined {
	return db.select().from(teams).where(eq(teams.id, teamId)).get();
}

/** Creates "Team N", where N is one higher than the highest number in use. */
export function createNextTeam(): Team {
	const name = `${TEAM_NAME_PREFIX}${highestTeamNumber() + 1}`;
	return db.insert(teams).values({ name }).returning().get();
}

export function deleteTeam(teamId: number): Result {
	if (countMembers(teamId) > 0) return failure('Alleen lege teams kunnen worden verwijderd');
	db.delete(teams).where(eq(teams.id, teamId)).run();
	return success();
}

/** A participant may join once; switching teams afterwards is an admin action. */
export function joinTeam(userId: number, teamId: number): Result {
	return db.transaction((tx) => {
		const user = tx.select().from(users).where(eq(users.id, userId)).get();
		if (!user) return failure('Onbekende deelnemer');
		if (user.teamId !== null) return failure('Je zit al in een team');
		const capacityError = checkCapacity(teamId);
		if (capacityError) return failure(capacityError);
		tx.update(users).set({ teamId }).where(eq(users.id, userId)).run();
		return success();
	});
}

/** Admin action: move a participant to another team, or remove them (teamId = null). */
export function assignUserToTeam(userId: number, teamId: number | null): Result {
	if (teamId !== null) {
		const capacityError = checkCapacity(teamId);
		if (capacityError) return failure(capacityError);
	}
	db.update(users).set({ teamId }).where(eq(users.id, userId)).run();
	return success();
}

export function renameTeam(userId: number, teamId: number, newName: string): Result {
	const user = db.select().from(users).where(eq(users.id, userId)).get();
	if (user?.teamId !== teamId) return failure('Alleen teamleden kunnen de naam wijzigen');
	const name = newName.trim();
	if (isNameTaken(name, teamId)) return failure('Deze teamnaam is al in gebruik');
	db.update(teams).set({ name }).where(eq(teams.id, teamId)).run();
	return success();
}

function checkCapacity(teamId: number): string | null {
	if (!getTeam(teamId)) return 'Dit team bestaat niet';
	if (countMembers(teamId) >= getSettings().maxTeamSize) return 'Dit team is al vol';
	return null;
}

function countMembers(teamId: number): number {
	const row = db.select({ total: count() }).from(users).where(eq(users.teamId, teamId)).get();
	return row?.total ?? 0;
}

function isNameTaken(name: string, exceptTeamId: number): boolean {
	const match = db
		.select({ id: teams.id })
		.from(teams)
		.where(sql`lower(${teams.name}) = lower(${name})`)
		.get();
	return match !== undefined && match.id !== exceptTeamId;
}

function highestTeamNumber(): number {
	const numbers = db
		.select({ name: teams.name })
		.from(teams)
		.all()
		.map((team) => parseTeamNumber(team.name));
	return Math.max(0, ...numbers);
}

function parseTeamNumber(name: string): number {
	const match = name.match(/^Team (\d+)$/);
	return match ? Number(match[1]) : 0;
}

export type TeamWithMembers = TeamWithMemberCount & { members: { id: number; name: string }[] };

export function listTeamsWithMembers(): TeamWithMembers[] {
	const members = db
		.select({ id: users.id, name: users.name, teamId: users.teamId })
		.from(users)
		.orderBy(asc(users.name))
		.all();
	return listTeamsWithMemberCount().map((team) => ({
		...team,
		members: members.filter((member) => member.teamId === team.id)
	}));
}
