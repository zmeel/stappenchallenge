import { and, asc, desc, eq, gte, isNotNull, sql } from 'drizzle-orm';
import { addDays, todayIso, type IsoDate } from '$lib/shared/dates';
import { db } from '../db';
import { stepEntries, teams, users } from '../db/schema';

export type TeamStanding = {
	id: number;
	name: string;
	memberCount: number;
	totalSteps: number;
	averagePerMember: number;
};

export type ParticipantStanding = {
	id: number;
	name: string;
	teamId: number | null;
	teamName: string | null;
	totalSteps: number;
};

const totalStepsPerUser = db
	.select({
		userId: stepEntries.userId,
		total: sql<number>`sum(${stepEntries.steps})`.as('total')
	})
	.from(stepEntries)
	.groupBy(stepEntries.userId)
	.as('user_totals');

const userTotal = sql<number>`coalesce(${totalStepsPerUser.total}, 0)`;

/** Teams ranked by the sum of all their members' steps. */
export function rankTeams(): TeamStanding[] {
	const teamTotal = sql<number>`coalesce(sum(${totalStepsPerUser.total}), 0)`;
	const rows = db
		.select({
			id: teams.id,
			name: teams.name,
			memberCount: sql<number>`count(${users.id})`,
			totalSteps: teamTotal
		})
		.from(teams)
		.leftJoin(users, eq(users.teamId, teams.id))
		.leftJoin(totalStepsPerUser, eq(totalStepsPerUser.userId, users.id))
		.groupBy(teams.id)
		.orderBy(desc(teamTotal), asc(teams.name))
		.all();
	return rows.map((row) => ({
		...row,
		averagePerMember: average(row.totalSteps, row.memberCount)
	}));
}

/** Participants (members of a team) ranked by their total steps. */
export function rankParticipants(teamId?: number): ParticipantStanding[] {
	return db
		.select({
			id: users.id,
			name: users.name,
			teamId: users.teamId,
			teamName: teams.name,
			totalSteps: userTotal
		})
		.from(users)
		.leftJoin(teams, eq(users.teamId, teams.id))
		.leftJoin(totalStepsPerUser, eq(totalStepsPerUser.userId, users.id))
		.where(teamId === undefined ? isNotNull(users.teamId) : eq(users.teamId, teamId))
		.orderBy(desc(userTotal), asc(users.name))
		.all();
}

/** Steps per member per day for the last `days` days (today included). */
export function recentStepsOfTeam(teamId: number, days = 7): Map<number, Record<IsoDate, number>> {
	const since = addDays(todayIso(), -(days - 1));
	const rows = db
		.select({ userId: stepEntries.userId, date: stepEntries.date, steps: stepEntries.steps })
		.from(stepEntries)
		.innerJoin(users, eq(users.id, stepEntries.userId))
		.where(and(eq(users.teamId, teamId), gte(stepEntries.date, since)))
		.all();
	return groupByUser(rows);
}

function groupByUser(rows: { userId: number; date: IsoDate; steps: number }[]) {
	const byUser = new Map<number, Record<IsoDate, number>>();
	for (const { userId, date, steps } of rows) {
		byUser.set(userId, { ...byUser.get(userId), [date]: steps });
	}
	return byUser;
}

function average(total: number, count: number): number {
	return count === 0 ? 0 : Math.round(total / count);
}
