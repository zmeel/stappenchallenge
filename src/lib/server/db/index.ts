import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import * as schema from './schema';

export type AppDatabase = ReturnType<typeof createDatabase>;

/** Opens (and migrates) a SQLite database. Use ':memory:' in tests. */
export function createDatabase(path: string) {
	if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
	const sqlite = openSqlite(path);
	sqlite.pragma('journal_mode = WAL');
	const db = drizzle(sqlite, { schema });
	runMigrations(sqlite, db);
	return db;
}

/**
 * Migrations rebuild tables, which SQLite only allows safely with foreign keys off
 * (a PRAGMA inside the migration's transaction is ignored). Integrity is checked afterwards.
 */
function runMigrations(sqlite: Database.Database, db: ReturnType<typeof drizzle<typeof schema>>) {
	sqlite.pragma('foreign_keys = OFF');
	migrate(db, { migrationsFolder: 'drizzle' });
	const violations = sqlite.pragma('foreign_key_check') as unknown[];
	if (violations.length > 0) throw new Error('Databasemigratie gaf ongeldige verwijzingen');
	sqlite.pragma('foreign_keys = ON');
}

function openSqlite(path: string): Database.Database {
	try {
		return new Database(path);
	} catch (error) {
		console.error(
			`Kan de database niet openen op "${path}". Controleer of deze map bestaat en ` +
				'schrijfbaar is (op de NAS: sudo chown -R 1000:1000 data).'
		);
		throw error;
	}
}

export const db = createDatabase(process.env.DATABASE_PATH ?? './data/stap.db');
