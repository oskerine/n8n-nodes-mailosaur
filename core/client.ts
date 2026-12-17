import type { Inbox, Message, MessageSummary, SearchCriteria, Transport } from './types';

const enc = encodeURIComponent;

export interface ListOptions {
	receivedAfter?: string;
	dir?: 'Received' | 'Sent';
	/** Maximum number of items to return; undefined = all */
	limit?: number;
	itemsPerPage?: number;
}

/** Thin, framework-independent Mailosaur API client. */
export class MailosaurClient {
	constructor(private readonly transport: Transport) {}

	// ---- inboxes (servers) ----
	async listInboxes(): Promise<Inbox[]> {
		const res = await this.transport<{ items: Inbox[] }>({ method: 'GET', path: '/api/servers' });
		return res.body.items ?? [];
	}

	async getInbox(id: string): Promise<Inbox> {
		return (await this.transport<Inbox>({ method: 'GET', path: '/api/servers/' + enc(id) })).body;
	}

	async createInbox(name: string): Promise<Inbox> {
		return (await this.transport<Inbox>({ method: 'POST', path: '/api/servers', body: { name } }))
			.body;
	}

	async updateInbox(id: string, changes: Partial<Inbox>): Promise<Inbox> {
		const current = await this.getInbox(id);
		return (
			await this.transport<Inbox>({
				method: 'PUT',
				path: '/api/servers/' + enc(id),
				body: { ...current, ...changes },
			})
		).body;
	}

	async deleteInbox(id: string): Promise<void> {
		await this.transport({ method: 'DELETE', path: '/api/servers/' + enc(id) });
	}

	// ---- messages ----
	async getMessage(id: string): Promise<Message> {
		return (await this.transport<Message>({ method: 'GET', path: '/api/messages/' + enc(id) }))
			.body;
	}

	async deleteMessage(id: string): Promise<void> {
		await this.transport({ method: 'DELETE', path: '/api/messages/' + enc(id) });
	}

	async deleteAllMessages(inboxId: string): Promise<void> {
		await this.transport({ method: 'DELETE', path: '/api/messages', qs: { server: inboxId } });
	}

	async listMessages(inboxId: string, options: ListOptions = {}): Promise<MessageSummary[]> {
		return this.paginate(
			(page, itemsPerPage) =>
				this.transport<{ items: MessageSummary[] }>({
					method: 'GET',
					path: '/api/messages',
					qs: {
						server: inboxId,
						page,
						itemsPerPage,
						receivedAfter: options.receivedAfter,
						dir: options.dir,
					},
				}),
			options,
		);
	}

	async searchMessages(
		inboxId: string,
		criteria: SearchCriteria,
		options: ListOptions = {},
	): Promise<MessageSummary[]> {
		return this.paginate(
			(page, itemsPerPage) =>
				this.searchPage(inboxId, criteria, {
					page,
					itemsPerPage,
					receivedAfter: options.receivedAfter,
					dir: options.dir,
				}).then((r) => r),
			options,
		);
	}

	/** One raw search call (used by waitForMessage to read the x-ms-delay polling hint). */
	searchPage(
		inboxId: string,
		criteria: SearchCriteria,
		qs: { page?: number; itemsPerPage?: number; receivedAfter?: string; dir?: string },
	) {
		return this.transport<{ items: MessageSummary[] }>({
			method: 'POST',
			path: '/api/messages/search',
			qs: { server: inboxId, ...qs },
			body: cleanCriteria(criteria),
		});
	}

	async createMessage(
		inboxId: string,
		message: {
			to?: string;
			from?: string;
			subject: string;
			text?: string;
			html?: string;
			send?: boolean;
		},
	): Promise<Message> {
		return (
			await this.transport<Message>({
				method: 'POST',
				path: '/api/messages',
				qs: { server: inboxId },
				body: message,
			})
		).body;
	}

	async forwardMessage(
		id: string,
		options: { to: string; text?: string; html?: string },
	): Promise<Message> {
		return (
			await this.transport<Message>({
				method: 'POST',
				path: '/api/messages/' + enc(id) + '/forward',
				body: options,
			})
		).body;
	}

	// ---- devices (authenticator / TOTP) ----
	async listDevices(): Promise<Array<Record<string, unknown>>> {
		return (
			(
				await this.transport<{ items: Array<Record<string, unknown>> }>({
					method: 'GET',
					path: '/api/devices',
				})
			).body.items ?? []
		);
	}

	async createDevice(name: string, sharedSecret: string): Promise<Record<string, unknown>> {
		return (
			await this.transport<Record<string, unknown>>({
				method: 'POST',
				path: '/api/devices',
				body: { name, sharedSecret },
			})
		).body;
	}

	async getDeviceOtp(id: string): Promise<{ code: string; expires: string }> {
		return (
			await this.transport<{ code: string; expires: string }>({
				method: 'GET',
				path: '/api/devices/' + enc(id) + '/otp',
			})
		).body;
	}

	async otpFromSecret(sharedSecret: string): Promise<{ code: string; expires: string }> {
		return (
			await this.transport<{ code: string; expires: string }>({
				method: 'POST',
				path: '/api/devices/otp',
				body: { sharedSecret },
			})
		).body;
	}

	async deleteDevice(id: string): Promise<void> {
		await this.transport({ method: 'DELETE', path: '/api/devices/' + enc(id) });
	}

	// ---- usage ----
	async usageLimits(): Promise<Record<string, unknown>> {
		return (
			await this.transport<Record<string, unknown>>({ method: 'GET', path: '/api/usage/limits' })
		).body;
	}

	async usageTransactions(): Promise<Array<Record<string, unknown>>> {
		return (
			(
				await this.transport<{ items: Array<Record<string, unknown>> }>({
					method: 'GET',
					path: '/api/usage/transactions',
				})
			).body.items ?? []
		);
	}

	private async paginate<T>(
		fetchPage: (page: number, itemsPerPage: number) => Promise<{ body: { items: T[] } }>,
		options: ListOptions,
	): Promise<T[]> {
		const limit = options.limit;
		const perPage = Math.min(
			1000,
			Math.max(1, options.itemsPerPage ?? (limit && limit < 1000 ? limit : 1000)),
		);
		const out: T[] = [];
		for (let page = 0; page < 10000; page++) {
			const items = (await fetchPage(page, perPage)).body.items ?? [];
			out.push(...items);
			if (items.length < perPage || (limit !== undefined && out.length >= limit)) break;
		}
		return limit !== undefined ? out.slice(0, limit) : out;
	}
}

export function cleanCriteria(c: SearchCriteria): SearchCriteria {
	const out: SearchCriteria = {};
	if (c.sentFrom) out.sentFrom = c.sentFrom.trim();
	if (c.sentTo) out.sentTo = c.sentTo.trim();
	if (c.subject) out.subject = c.subject;
	if (c.body) out.body = c.body;
	if (c.match) out.match = c.match;
	return out;
}

export function hasCriteria(c: SearchCriteria): boolean {
	return Boolean(c.sentFrom || c.sentTo || c.subject || c.body);
}
