import { hash, verify } from '@node-rs/argon2';
import { randomBytes } from 'node:crypto';

// Argon2id with the library's recommended defaults.
export function hashPassword(password: string): Promise<string> {
	return hash(password);
}

export function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
	return verify(passwordHash, password);
}

/** Readable temporary password, e.g. "kx7p-2mqa-9tfe". */
export function generateTemporaryPassword(): string {
	const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
	const characters = [...randomBytes(12)].map((byte) => alphabet[byte % alphabet.length]);
	return [0, 4, 8].map((start) => characters.slice(start, start + 4).join('')).join('-');
}
