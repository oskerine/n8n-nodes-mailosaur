import { cleanCriteria, hasCriteria, MailosaurClient } from './client';
import type { Message, SearchCriteria } from './types';

export class WaitTimeoutError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'WaitTimeoutError';
	}
}

const DEFAULT_DELAY_MS = 1000;

/** Delay hint from Mailosaur's x-ms-delay header ("1000,1000,2000,..."), as the official clients do. */
export function pollDelay(header: string | string[] | undefined, pollCount: number): number {
	const value = Array.isArray(header) ? header.join(',') : header;
	if (!value) return DEFAULT_DELAY_MS;
	const delays = value.split(',').map((entry) => {
		const t = entry.trim();
		const n = Number(t);
		return /^[0-9]+$/.test(t) && Number.isSafeInteger(n) ? n : DEFAULT_DELAY_MS;
	});
	return delays[Math.min(pollCount, delays.length - 1)];
}

export interface WaitOptions {
	timeoutMs: number;
	/** ISO date; only messages received after this are considered */
	receivedAfter: string;
	dir?: 'Received' | 'Sent';
	sleep: (ms: number) => Promise<unknown>;
	now?: () => number;
}

export interface WaitResult {
	message: Message;
	attempts: number;
	waitedMs: number;
}

/** Poll search until a matching message arrives, then return the full message (newest match). */
export async function waitForMessage(
	client: MailosaurClient,
	inboxId: string,
	criteria: SearchCriteria,
	options: WaitOptions,
): Promise<WaitResult> {
	if (!hasCriteria(criteria)) {
		throw new Error('Set at least one search criterion (Sent To, Sent From, Subject or Body)');
	}
	const now = options.now ?? Date.now;
	const start = now();
	let attempts = 0;
	for (;;) {
		attempts++;
		const res = await client.searchPage(inboxId, criteria, {
			page: 0,
			itemsPerPage: 1,
			receivedAfter: options.receivedAfter,
			dir: options.dir,
		});
		const first = res.body.items?.[0];
		if (first) {
			const message = await client.getMessage(first.id);
			return { message, attempts, waitedMs: now() - start };
		}
		const delay = pollDelay(res.headers['x-ms-delay'], attempts - 1);
		if (now() - start + delay > options.timeoutMs) {
			throw new WaitTimeoutError(
				'No matching message arrived within ' +
					Math.round(options.timeoutMs / 1000) +
					' s. Criteria: ' +
					JSON.stringify(cleanCriteria(criteria)) +
					', received after ' +
					options.receivedAfter +
					'.',
			);
		}
		await options.sleep(delay);
	}
}
