/**
 * Slows down password guessing: after too many failures a visitor (by address) or an
 * account (by e-mail) has to wait. Kept in memory: a restart clears it, which is fine
 * for a small app on one server, and the block is always temporary.
 */

const WINDOW_MS = 15 * 60 * 1000;
// Pruning on every failure would be wasteful; only once the map has grown.
const PRUNE_THRESHOLD = 1000;

export const TOO_MANY_ATTEMPTS = 'Te veel pogingen. Probeer het over 15 minuten opnieuw.';

type FailureWindow = { failures: number; resetsAt: number };

export type AttemptLimiter = {
	isBlocked(key: string): boolean;
	recordFailure(key: string): void;
	reset(key: string): void;
};

/** Allows `maxFailures` failures per key within one window; the window starts at the first. */
export function createAttemptLimiter(
	maxFailures: number,
	windowMs = WINDOW_MS,
	now: () => number = Date.now
): AttemptLimiter {
	const windows = new Map<string, FailureWindow>();
	const activeWindow = (key: string) => unexpiredWindow(windows.get(key), now());
	return {
		isBlocked: (key) => (activeWindow(key)?.failures ?? 0) >= maxFailures,
		recordFailure: (key) => {
			if (windows.size >= PRUNE_THRESHOLD) pruneExpired(windows, now());
			const window = activeWindow(key) ?? { failures: 0, resetsAt: now() + windowMs };
			window.failures += 1;
			windows.set(key, window);
		},
		reset: (key) => void windows.delete(key)
	};
}

function unexpiredWindow(window: FailureWindow | undefined, currentTime: number) {
	return window && window.resetsAt > currentTime ? window : undefined;
}

function pruneExpired(windows: Map<string, FailureWindow>, currentTime: number): void {
	for (const [key, window] of windows) {
		if (window.resetsAt <= currentTime) windows.delete(key);
	}
}

// Per address generous enough for a family behind one router; per account strict.
const failedLoginsByAddress = createAttemptLimiter(20);
const failedLoginsByEmail = createAttemptLimiter(5);
const failedRegistrationsByAddress = createAttemptLimiter(10);

function emailKey(email: string): string {
	return email.trim().toLowerCase();
}

export function isLoginBlocked(address: string, email: string): boolean {
	return failedLoginsByAddress.isBlocked(address) || failedLoginsByEmail.isBlocked(emailKey(email));
}

export function recordFailedLogin(address: string, email: string): void {
	failedLoginsByAddress.recordFailure(address);
	failedLoginsByEmail.recordFailure(emailKey(email));
}

/** A correct password clears the account's count, so earlier typos don't linger. */
export function recordSuccessfulLogin(email: string): void {
	failedLoginsByEmail.reset(emailKey(email));
}

export function isRegistrationBlocked(address: string): boolean {
	return failedRegistrationsByAddress.isBlocked(address);
}

/** Counts every refused registration, such as a wrong invite code or admin setup code. */
export function recordFailedRegistration(address: string): void {
	failedRegistrationsByAddress.recordFailure(address);
}
