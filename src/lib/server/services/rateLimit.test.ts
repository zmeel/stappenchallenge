import { describe, expect, it } from 'vitest';
import {
	createAttemptLimiter,
	isLoginBlocked,
	recordFailedLogin,
	recordSuccessfulLogin
} from './rateLimit';

function fakeClock(start = 0) {
	const clock = { time: start, now: () => clock.time };
	return clock;
}

describe('createAttemptLimiter', () => {
	it('blocks after the maximum number of failures', () => {
		const limiter = createAttemptLimiter(3, 1000, fakeClock().now);
		limiter.recordFailure('a');
		limiter.recordFailure('a');
		expect(limiter.isBlocked('a')).toBe(false);
		limiter.recordFailure('a');
		expect(limiter.isBlocked('a')).toBe(true);
		expect(limiter.isBlocked('b')).toBe(false);
	});

	it('lifts the block once the window has passed', () => {
		const clock = fakeClock();
		const limiter = createAttemptLimiter(1, 1000, clock.now);
		limiter.recordFailure('a');
		clock.time = 999;
		expect(limiter.isBlocked('a')).toBe(true);
		clock.time = 1000;
		expect(limiter.isBlocked('a')).toBe(false);
	});

	it('starts over after a reset', () => {
		const limiter = createAttemptLimiter(1, 1000, fakeClock().now);
		limiter.recordFailure('a');
		limiter.reset('a');
		expect(limiter.isBlocked('a')).toBe(false);
	});
});

describe('login throttling', () => {
	it('blocks an account after five failures, whatever the letter case', () => {
		for (let attempt = 0; attempt < 5; attempt++)
			recordFailedLogin(`10.0.0.${attempt}`, 'Jan@x.nl');
		expect(isLoginBlocked('10.0.1.1', 'jan@x.nl')).toBe(true);
		expect(isLoginBlocked('10.0.1.1', 'piet@x.nl')).toBe(false);
	});

	it('blocks an address after twenty failures', () => {
		for (let attempt = 0; attempt < 20; attempt++)
			recordFailedLogin('10.9.9.9', `p${attempt}@x.nl`);
		expect(isLoginBlocked('10.9.9.9', 'nieuw@x.nl')).toBe(true);
	});

	it('clears the account count after a successful login', () => {
		for (let attempt = 0; attempt < 4; attempt++) recordFailedLogin('10.1.1.1', 'kim@x.nl');
		recordSuccessfulLogin('kim@x.nl');
		recordFailedLogin('10.1.1.1', 'kim@x.nl');
		expect(isLoginBlocked('10.2.2.2', 'kim@x.nl')).toBe(false);
	});
});
