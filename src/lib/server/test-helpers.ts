import { db } from './db';
import {
	challenges,
	sessions,
	settings,
	stepEntries,
	teamMembers,
	teams,
	users
} from './db/schema';

/** Empties every table so each test starts from a clean database. */
export function resetDatabase(): void {
	for (const table of [sessions, stepEntries, teamMembers, teams, users, challenges, settings]) {
		db.delete(table).run();
	}
}
