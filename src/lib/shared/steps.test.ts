import { describe, expect, it } from 'vitest';
import { formatSteps, parseSteps, splitPastedValues } from './steps';

describe('parseSteps', () => {
	it('accepts plain and formatted numbers', () => {
		expect(parseSteps('12345')).toEqual({ ok: true, steps: 12345 });
		expect(parseSteps('12.345')).toEqual({ ok: true, steps: 12345 });
		expect(parseSteps(' 12 345 ')).toEqual({ ok: true, steps: 12345 });
	});

	it('treats an empty cell as "no entry"', () => {
		expect(parseSteps('')).toEqual({ ok: true, steps: null });
	});

	it('rejects decimals, text and absurd values', () => {
		expect(parseSteps('12,5').ok).toBe(false);
		expect(parseSteps('abc').ok).toBe(false);
		expect(parseSteps('-5').ok).toBe(false);
		expect(parseSteps('100001').ok).toBe(false);
	});
});

describe('formatSteps', () => {
	it('uses Dutch thousands separators', () => {
		expect(formatSteps(12345)).toBe('12.345');
	});
});

describe('splitPastedValues', () => {
	it('splits Excel columns and rows', () => {
		expect(splitPastedValues('1000\n2000\r\n3000\n')).toEqual(['1000', '2000', '3000']);
		expect(splitPastedValues('1000\t2000\t3000')).toEqual(['1000', '2000', '3000']);
	});
});
