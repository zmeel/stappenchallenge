import { sql } from 'drizzle-orm';
import { integer, primaryKey, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

const createdAt = () =>
	text('created_at')
		.notNull()
		.default(sql`(CURRENT_TIMESTAMP)`);

/** A challenge period. The one with the highest id is active; the others are archived. */
export const challenges = sqliteTable('challenges', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	name: text('name').notNull(),
	startDate: text('start_date').notNull(),
	endDate: text('end_date').notNull(),
	maxTeamSize: integer('max_team_size').notNull(),
	entryLocked: integer('entry_locked', { mode: 'boolean' }).notNull().default(false),
	createdAt: createdAt()
});

export const teams = sqliteTable(
	'teams',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		challengeId: integer('challenge_id')
			.notNull()
			.references(() => challenges.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		createdAt: createdAt()
	},
	(table) => [uniqueIndex('teams_challenge_name_unique').on(table.challengeId, table.name)]
);

export const users = sqliteTable('users', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	name: text('name').notNull(),
	email: text('email').notNull().unique(),
	passwordHash: text('password_hash').notNull(),
	isAdmin: integer('is_admin', { mode: 'boolean' }).notNull().default(false),
	createdAt: createdAt()
});

/** Which team a participant is in, per challenge (at most one team per challenge). */
export const teamMembers = sqliteTable(
	'team_members',
	{
		challengeId: integer('challenge_id')
			.notNull()
			.references(() => challenges.id, { onDelete: 'cascade' }),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		teamId: integer('team_id')
			.notNull()
			.references(() => teams.id, { onDelete: 'cascade' })
	},
	(table) => [primaryKey({ columns: [table.challengeId, table.userId] })]
);

export const sessions = sqliteTable('sessions', {
	id: text('id').primaryKey(),
	userId: integer('user_id')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull()
});

/** Steps are stored per day; a challenge counts the days within its own period. */
export const stepEntries = sqliteTable(
	'step_entries',
	{
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		date: text('date').notNull(),
		steps: integer('steps').notNull(),
		updatedAt: text('updated_at')
			.notNull()
			.default(sql`(CURRENT_TIMESTAMP)`)
	},
	(table) => [primaryKey({ columns: [table.userId, table.date] })]
);

/** Site-wide settings (single row). */
export const settings = sqliteTable('settings', {
	id: integer('id').primaryKey(),
	inviteCode: text('invite_code').notNull()
});

export type User = typeof users.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type Challenge = typeof challenges.$inferSelect;
