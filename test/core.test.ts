import { describe, expect, it } from 'vitest';
import { MailosaurClient } from '../core/client';
import { extract, plainText } from '../core/extract';
import { simplifyMessage } from '../core/simplify';
import type { Message, Transport, TransportRequest } from '../core/types';
import { pollDelay, waitForMessage, WaitTimeoutError } from '../core/wait';

function fakeTransport(
	handler: (req: TransportRequest) => { body: unknown; headers?: Record<string, string> },
) {
	const calls: TransportRequest[] = [];
	const t: Transport = async <T>(req: TransportRequest) => {
		calls.push(req);
		const r = handler(req);
		return { statusCode: 200, headers: r.headers ?? {}, body: r.body as T };
	};
	return { t, calls };
}

const msg = (over: Partial<Message> = {}): Message => ({
	id: 'm1',
	type: 'Email',
	received: '2026-12-17T10:00:00Z',
	subject: 'Your code',
	from: [{ name: 'App', email: 'noreply@app.test' }],
	to: [{ email: 'user@abc.mailosaur.net' }],
	html: {
		body: '<p>Code <b>482913</b></p><a href="https://app.test/verify?t=1">Verify</a>',
		links: [{ href: 'https://app.test/verify?t=1' }, { href: 'https://app.test/help' }],
		codes: [{ value: '482913' }],
	},
	text: {
		body: 'Code 482913 https://app.test/verify?t=1',
		links: [{ href: 'https://app.test/verify?t=1' }],
		codes: [{ value: '482913' }],
	},
	...over,
});

describe('pollDelay', () => {
	it('uses the x-ms-delay list by poll count and clamps to the last value', () => {
		expect(pollDelay('100,200,500', 0)).toBe(100);
		expect(pollDelay('100,200,500', 1)).toBe(200);
		expect(pollDelay('100,200,500', 9)).toBe(500);
	});
	it('defaults to 1000 ms for missing or bad values', () => {
		expect(pollDelay(undefined, 0)).toBe(1000);
		expect(pollDelay('abc', 0)).toBe(1000);
	});
});

describe('extract', () => {
	it('prefers codes detected by Mailosaur and de-duplicates links', () => {
		const x = extract(msg());
		expect(x.code).toBe('482913');
		expect(x.links).toEqual(['https://app.test/verify?t=1', 'https://app.test/help']);
	});
	it('falls back to 4-8 digit numbers when Mailosaur found no code', () => {
		const m = msg({ html: { body: '<p>PIN: 7741, ref 123</p>' }, text: undefined });
		expect(extract(m).codes).toEqual(['7741']);
	});
	it('uses a custom pattern with a capture group', () => {
		const m = msg({ text: { body: 'Your token is AB-12CD. Do not share.' } });
		expect(extract(m, { codePattern: 'token is ([A-Z0-9-]+)' }).code).toBe('AB-12CD');
	});
	it('filters links by text and by /regex/', () => {
		expect(extract(msg(), { linkFilter: '/verify' }).links).toEqual([
			'https://app.test/verify?t=1',
		]);
		expect(extract(msg(), { linkFilter: '/help$/' }).links).toEqual(['https://app.test/help']);
	});
	it('strips HTML for plain text', () => {
		expect(plainText(msg({ text: undefined }))).toBe('Code 482913 Verify');
	});
});

describe('simplifyMessage', () => {
	it('returns at most 10 fields', () => {
		const s = simplifyMessage(msg());
		expect(Object.keys(s).length).toBeLessThanOrEqual(10);
		expect(s).toMatchObject({
			id: 'm1',
			from: 'noreply@app.test',
			to: ['user@abc.mailosaur.net'],
			code: '482913',
		});
	});

	it('uses HTML-derived plain text when a message has no text part', () => {
		const htmlOnly = msg({ text: undefined });
		const s = simplifyMessage(htmlOnly);
		expect(s.text).toBe('Code 482913 Verify');
		expect(Object.keys(s).length).toBeLessThanOrEqual(10);
	});
});

describe('MailosaurClient', () => {
	it('paginates list results until a short page and honours limit', async () => {
		const { t, calls } = fakeTransport((req) => {
			const page = Number(req.qs?.page);
			return {
				body: { items: page < 2 ? [{ id: 'a' + page }, { id: 'b' + page }] : [{ id: 'c' }] },
			};
		});
		const c = new MailosaurClient(t);
		const all = await c.listMessages('srv', { itemsPerPage: 2 });
		expect(all.map((m) => m.id)).toEqual(['a0', 'b0', 'a1', 'b1', 'c']);
		expect(calls[0]).toMatchObject({
			method: 'GET',
			path: '/api/messages',
			qs: { server: 'srv', page: 0, itemsPerPage: 2 },
		});
		const limited = await new MailosaurClient(t).listMessages('srv', { limit: 3, itemsPerPage: 2 });
		expect(limited).toHaveLength(3);
	});
	it('encodes path ids and sends trimmed criteria', async () => {
		const { t, calls } = fakeTransport(() => ({ body: { items: [] } }));
		const c = new MailosaurClient(t);
		await c.getMessage('a/b');
		await c.searchMessages('srv', { sentTo: ' x@y.z ', subject: '' });
		expect(calls[0].path).toBe('/api/messages/a%2Fb');
		expect(calls[1]).toMatchObject({
			method: 'POST',
			path: '/api/messages/search',
			body: { sentTo: 'x@y.z' },
		});
	});
	it('updateInbox merges changes into the current inbox', async () => {
		const { t, calls } = fakeTransport((req) => ({
			body: req.method === 'GET' ? { id: 's1', name: 'Old', users: [] } : req.body,
		}));
		const r = await new MailosaurClient(t).updateInbox('s1', { name: 'New' });
		expect(calls[1]).toMatchObject({ method: 'PUT', body: { id: 's1', name: 'New', users: [] } });
		expect(r.name).toBe('New');
	});
});

describe('waitForMessage', () => {
	it('polls with the server delay hint and returns the full message', async () => {
		let searches = 0;
		const { t } = fakeTransport((req) => {
			if (req.path === '/api/messages/search') {
				searches++;
				return {
					body: { items: searches < 3 ? [] : [{ id: 'm1' }] },
					headers: { 'x-ms-delay': '10,20' },
				};
			}
			return { body: msg() };
		});
		const slept: number[] = [];
		let clock = 0;
		const r = await waitForMessage(
			new MailosaurClient(t),
			'srv',
			{ sentTo: 'u@srv.mailosaur.net' },
			{
				timeoutMs: 1000,
				receivedAfter: '2026-12-17T00:00:00Z',
				sleep: async (ms) => {
					slept.push(ms);
					clock += ms;
				},
				now: () => clock,
			},
		);
		expect(r.message.id).toBe('m1');
		expect(r.attempts).toBe(3);
		expect(slept).toEqual([10, 20]);
	});
	it('throws WaitTimeoutError when nothing arrives in time', async () => {
		const { t } = fakeTransport(() => ({ body: { items: [] }, headers: { 'x-ms-delay': '400' } }));
		let clock = 0;
		await expect(
			waitForMessage(
				new MailosaurClient(t),
				'srv',
				{ subject: 'x' },
				{
					timeoutMs: 1000,
					receivedAfter: 'x',
					sleep: async (ms) => {
						clock += ms;
					},
					now: () => clock,
				},
			),
		).rejects.toBeInstanceOf(WaitTimeoutError);
	});
	it('requires at least one criterion', async () => {
		const { t } = fakeTransport(() => ({ body: { items: [] } }));
		await expect(
			waitForMessage(
				new MailosaurClient(t),
				'srv',
				{},
				{ timeoutMs: 1, receivedAfter: 'x', sleep: async () => {} },
			),
		).rejects.toThrow(/criterion/);
	});
});
