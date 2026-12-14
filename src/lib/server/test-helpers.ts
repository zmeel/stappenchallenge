import { db } from './db';
import { sessions, settings, stepEntries, teams, users } from './db/schema';

/** Empties every table so each test starts from a clean database. */
export function resetDatabase(): void {
	for (const table of [sessions, stepEntries, users, teams, settings]) {
		db.delete(table).run();
	}
}
