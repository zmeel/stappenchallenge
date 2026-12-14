/** Outcome of a business action: either success with data, or a user-facing (Dutch) error. */
export type Result<T = void> = { ok: true; value: T } | { ok: false; error: string };

export function success<T>(value: T): Result<T>;
export function success(): Result<void>;
export function success<T>(value?: T): Result<T | undefined> {
	return { ok: true, value };
}

export function failure(error: string): { ok: false; error: string } {
	return { ok: false, error };
}
