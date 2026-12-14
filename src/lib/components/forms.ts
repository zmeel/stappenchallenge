import type { SubmitFunction } from '@sveltejs/kit';

/** use:enhance helper that reports whether a form is being submitted. */
export function trackSubmitting(setBusy: (busy: boolean) => void, reset = true): SubmitFunction {
	return () => {
		setBusy(true);
		return async ({ update }) => {
			await update({ reset });
			setBusy(false);
		};
	};
}
