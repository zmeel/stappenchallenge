import { SvelteMap } from 'svelte/reactivity';
import type { IsoDate } from '#lib/shared/dates.ts';
import { formatSteps, parseSteps, splitPastedValues } from '#lib/shared/steps.ts';

export type CellStatus = 'idle' | 'saving' | 'saved' | 'error';

export type Cell = {
	text: string;
	saved: number | null;
	status: CellStatus;
	error?: string;
};

type StepChange = { date: IsoDate; steps: number | null };
type SaveResult = { date: IsoDate; ok: boolean; error?: string };

const SAVED_BADGE_MS = 2500;

/** Holds the editable cells of the step grid and saves changes to the server. */
export class StepGridState {
	cells = new SvelteMap<IsoDate, Cell>();
	private editableDates: IsoDate[];

	constructor(editableDates: IsoDate[], savedSteps: Record<IsoDate, number>) {
		this.editableDates = editableDates;
		for (const date of editableDates) {
			const saved = savedSteps[date] ?? null;
			this.cells.set(date, { text: toText(saved), saved, status: 'idle' });
		}
	}

	/** Steps shown in totals: the typed value when valid, otherwise the saved value. */
	stepsOn(date: IsoDate, readOnlySteps: Record<IsoDate, number>): number {
		const cell = this.cells.get(date);
		if (!cell) return readOnlySteps[date] ?? 0;
		const parsed = parseSteps(cell.text);
		return (parsed.ok ? parsed.steps : cell.saved) ?? 0;
	}

	isMissing(date: IsoDate): boolean {
		const cell = this.cells.get(date);
		return cell !== undefined && cell.saved === null && cell.text.trim() === '';
	}

	missingDates(): IsoDate[] {
		return this.editableDates.filter((date) => this.isMissing(date));
	}

	setText(date: IsoDate, text: string): void {
		this.update(date, { text, status: 'idle', error: undefined });
	}

	revert(date: IsoDate): void {
		const cell = this.cells.get(date);
		if (cell) this.setText(date, toText(cell.saved));
	}

	/** Validates a cell and saves it when its value changed. */
	async commit(date: IsoDate): Promise<void> {
		const change = this.pendingChange(date);
		if (change) await this.save([change]);
	}

	/** Fills consecutive editable days, starting at `date`, with pasted values. */
	async paste(date: IsoDate, clipboardText: string): Promise<IsoDate | null> {
		const values = splitPastedValues(clipboardText);
		const targets = this.editableDates.filter((day) => day >= date).slice(0, values.length);
		targets.forEach((target, index) => this.setText(target, values[index]));
		const changes = targets.map((target) => this.pendingChange(target));
		const validChanges = changes.filter((change): change is StepChange => change !== null);
		if (validChanges.length > 0) await this.save(validChanges);
		return targets.at(-1) ?? null;
	}

	/** The change to save for a cell; null when invalid (cell shows error) or unchanged. */
	private pendingChange(date: IsoDate): StepChange | null {
		const cell = this.cells.get(date);
		if (!cell) return null;
		const parsed = parseSteps(cell.text);
		if (!parsed.ok) {
			this.update(date, { status: 'error', error: parsed.error });
			return null;
		}
		if (parsed.steps === cell.saved) {
			this.update(date, { text: toText(cell.saved) });
			return null;
		}
		return { date, steps: parsed.steps };
	}

	private async save(changes: StepChange[]): Promise<void> {
		for (const { date } of changes) this.update(date, { status: 'saving', error: undefined });
		try {
			const results = await postChanges(changes);
			results.forEach((result, index) => this.applyResult(result, changes[index].steps));
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Opslaan mislukt';
			for (const { date } of changes) this.update(date, { status: 'error', error: message });
		}
	}

	private applyResult(result: SaveResult, steps: number | null): void {
		if (!result.ok) {
			this.update(result.date, { status: 'error', error: result.error });
			return;
		}
		this.update(result.date, { saved: steps, text: toText(steps), status: 'saved' });
		setTimeout(() => {
			if (this.cells.get(result.date)?.status === 'saved')
				this.update(result.date, { status: 'idle' });
		}, SAVED_BADGE_MS);
	}

	private update(date: IsoDate, patch: Partial<Cell>): void {
		const cell = this.cells.get(date);
		if (cell) this.cells.set(date, { ...cell, ...patch });
	}
}

async function postChanges(changes: StepChange[]): Promise<SaveResult[]> {
	const response = await fetch('/api/stappen', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ changes })
	});
	if (response.status === 401) throw new Error('Je sessie is verlopen. Log opnieuw in.');
	if (!response.ok) throw new Error('Opslaan mislukt. Probeer het opnieuw.');
	return (await response.json()).results;
}

function toText(steps: number | null): string {
	return steps === null ? '' : formatSteps(steps);
}
