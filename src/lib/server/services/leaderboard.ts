import { and, asc, between, desc, eq, inArray, sql } from 'drizzle-orm';
import { addDays, datesBetween, todayIso, type IsoDate } from '#lib/shared/dates.ts';
import { db } from '../db';
import { stepEntries, teamMembers, teams, users, type Challenge } from '../db/schema';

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
	teamId: number;
	teamName: string;
	totalSteps: number;
};

type Period = Pick<Challenge, 'startDate' | 'endDate'>;

/** Steps per participant, counting only days within the challenge period. */
function totalsWithin(period: Period) {
	return db
		.select({
			userId: stepEntries.userId,
			total: sql<number>`sum(${stepEntries.steps})`.as('total')
		})
		.from(stepEntries)
		.where(between(stepEntries.date, period.startDate, period.endDate))
		.groupBy(stepEntries.userId)
		.as('user_totals');
}

/** Teams of a challenge ranked by the sum of all their members' steps. */
export function rankTeams(challenge: Challenge): TeamStanding[] {
	return teamTotals(challenge).map((row) => ({
		...row,
		averagePerMember: average(row.totalSteps, row.memberCount)
	}));
}

function teamTotals(challenge: Challenge) {
	const totals = totalsWithin(challenge);
	const teamTotal = sql<number>`coalesce(sum(${totals.total}), 0)`;
	return db
		.select({
			id: teams.id,
			name: teams.name,
			memberCount: sql<number>`count(${teamMembers.userId})`,
			totalSteps: teamTotal
		})
		.from(teams)
		.leftJoin(teamMembers, eq(teamMembers.teamId, teams.id))
		.leftJoin(totals, eq(totals.userId, teamMembers.userId))
		.where(eq(teams.challengeId, challenge.id))
		.groupBy(teams.id)
		.orderBy(desc(teamTotal), asc(teams.name))
		.all();
}

/** Participants of a challenge (optionally of one team) ranked by their total steps. */
export function rankParticipants(challenge: Challenge, teamId?: number): ParticipantStanding[] {
	const totals = totalsWithin(challenge);
	const userTotal = sql<number>`coalesce(${totals.total}, 0)`;
	const inChallenge = eq(teamMembers.challengeId, challenge.id);
	return db
		.select({
			id: users.id,
			name: users.name,
			teamId: teams.id,
			teamName: teams.name,
			totalSteps: userTotal
		})
		.from(teamMembers)
		.innerJoin(users, eq(users.id, teamMembers.userId))
		.innerJoin(teams, eq(teams.id, teamMembers.teamId))
		.leftJoin(totals, eq(totals.userId, users.id))
		.where(teamId === undefined ? inChallenge : and(inChallenge, eq(teamMembers.teamId, teamId)))
		.orderBy(desc(userTotal), asc(users.name))
		.all();
}

/** The last `days` days of the challenge that have already started (up to today). */
export function recentChallengeDates(challenge: Challenge, days = 7): IsoDate[] {
	const today = todayIso();
	const lastDate = challenge.endDate < today ? challenge.endDate : today;
	const firstDate = addDays(lastDate, -(days - 1));
	const start = firstDate > challenge.startDate ? firstDate : challenge.startDate;
	return start > lastDate ? [] : datesBetween(start, lastDate);
}

/** Steps per member per day, for the given dates: Map<userId, { date: steps }>. */
export function stepsOfMembers(userIds: number[], dates: IsoDate[]) {
	if (userIds.length === 0 || dates.length === 0) return new Map<number, Record<IsoDate, number>>();
	const rows = db
		.select({ userId: stepEntries.userId, date: stepEntries.date, steps: stepEntries.steps })
		.from(stepEntries)
		.where(and(inArray(stepEntries.userId, userIds), inArray(stepEntries.date, dates)))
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
