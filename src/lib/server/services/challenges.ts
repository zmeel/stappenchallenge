import { and, desc, eq, gte, lte, ne } from 'drizzle-orm';
import { addDays, formatDayMonth, todayIso, type IsoDate } from '#lib/shared/dates.ts';
import { failure, success, type Result } from '#lib/shared/result.ts';
import { db } from '../db';
import { challenges, type Challenge } from '../db/schema';

export type ChallengeSettings = Omit<Challenge, 'id' | 'createdAt'>;
export type NewChallenge = Omit<ChallengeSettings, 'entryLocked'>;

/** The most recently started challenge; created with defaults on first use. */
export function getActiveChallenge(): Challenge {
	const active = db.select().from(challenges).orderBy(desc(challenges.id)).limit(1).get();
	return active ?? db.insert(challenges).values(defaultChallenge()).returning().get();
}

export function getChallenge(challengeId: number): Challenge | undefined {
	return db.select().from(challenges).where(eq(challenges.id, challengeId)).get();
}

export function isActiveChallenge(challenge: Challenge): boolean {
	return challenge.id === getActiveChallenge().id;
}

/** Earlier challenges, most recent first. */
export function listArchivedChallenges(): Challenge[] {
	const activeId = getActiveChallenge().id;
	return db
		.select()
		.from(challenges)
		.where(ne(challenges.id, activeId))
		.orderBy(desc(challenges.startDate))
		.all();
}

export function updateActiveChallenge(values: ChallengeSettings): Result {
	const active = getActiveChallenge();
	const overlap = findOverlappingChallenge(values.startDate, values.endDate, active.id);
	if (overlap) return failure(overlapMessage(overlap));
	db.update(challenges).set(values).where(eq(challenges.id, active.id)).run();
	return success();
}

/** Archives (and locks) the active challenge and starts a new one without teams. */
export function startNewChallenge(values: NewChallenge): Result<Challenge> {
	const previous = getActiveChallenge();
	if (values.startDate <= previous.endDate) {
		return failure(`De nieuwe challenge moet na ${formatDayMonth(previous.endDate)} beginnen`);
	}
	return db.transaction(() => {
		db.update(challenges).set({ entryLocked: true }).where(eq(challenges.id, previous.id)).run();
		return success(db.insert(challenges).values(values).returning().get());
	});
}

function findOverlappingChallenge(start: IsoDate, end: IsoDate, exceptId: number) {
	return db
		.select()
		.from(challenges)
		.where(
			and(
				ne(challenges.id, exceptId),
				lte(challenges.startDate, end),
				gte(challenges.endDate, start)
			)
		)
		.get();
}

function overlapMessage(other: Challenge): string {
	const period = `${formatDayMonth(other.startDate)} – ${formatDayMonth(other.endDate)}`;
	return `Deze periode overlapt met "${other.name}" (${period})`;
}

function defaultChallenge(): NewChallenge {
	const today = todayIso();
	return {
		name: `Stappenchallenge ${today.slice(0, 4)}`,
		startDate: today,
		endDate: addDays(today, 27),
		maxTeamSize: 5
	};
}
