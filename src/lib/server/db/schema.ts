import { sql } from 'drizzle-orm';
import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

const createdAt = () =>
	text('created_at')
		.notNull()
		.default(sql`(CURRENT_TIMESTAMP)`);

export const teams = sqliteTable('teams', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	name: text('name').notNull().unique(),
	createdAt: createdAt()
});

export const users = sqliteTable('users', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	name: text('name').notNull(),
	email: text('email').notNull().unique(),
	passwordHash: text('password_hash').notNull(),
	isAdmin: integer('is_admin', { mode: 'boolean' }).notNull().default(false),
	teamId: integer('team_id').references(() => teams.id, { onDelete: 'set null' }),
	createdAt: createdAt()
});

export const sessions = sqliteTable('sessions', {
	id: text('id').primaryKey(),
	userId: integer('user_id')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull()
});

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

export const settings = sqliteTable('settings', {
	id: integer('id').primaryKey(),
	maxTeamSize: integer('max_team_size').notNull(),
	startDate: text('start_date').notNull(),
	endDate: text('end_date').notNull(),
	inviteCode: text('invite_code').notNull(),
	entryLocked: integer('entry_locked', { mode: 'boolean' }).notNull().default(false)
});

export type User = typeof users.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type Settings = typeof settings.$inferSelect;
