import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { NodeOperationError, sleep } from 'n8n-workflow';
import type { MailosaurClient } from '../../../core/client';
import { simplifyMessage, simplifySummary, withExtracted } from '../../../core/simplify';
import type { SearchCriteria } from '../../../core/types';
import { waitForMessage, WaitTimeoutError } from '../../../core/wait';

export type Handler = (
	ctx: IExecuteFunctions,
	i: number,
	client: MailosaurClient,
) => Promise<IDataObject | IDataObject[]>;

const inbox = (ctx: IExecuteFunctions, i: number) =>
	String(ctx.getNodeParameter('inboxId', i, '', { extractValue: true })).trim();
const str = (ctx: IExecuteFunctions, name: string, i: number) =>
	String(ctx.getNodeParameter(name, i, '') ?? '').trim();
const obj = (ctx: IExecuteFunctions, name: string, i: number) =>
	(ctx.getNodeParameter(name, i, {}) ?? {}) as IDataObject;
const limitOf = (ctx: IExecuteFunctions, i: number) =>
	ctx.getNodeParameter('returnAll', i, false)
		? undefined
		: (ctx.getNodeParameter('limit', i, 50) as number);
const deleted = (): IDataObject => ({ deleted: true });
const asData = <T>(v: T) => v as unknown as IDataObject;

function extractOpts(o: IDataObject) {
	return {
		codePattern: (o.codePattern as string) || undefined,
		linkFilter: (o.linkFilter as string) || undefined,
	};
}

/**
 * Operation handlers keyed by resource and operation. To add an operation: add its UI in
 * descriptions/<resource>.ts and one handler here.
 */
export const handlers: Record<string, Record<string, Handler>> = {
	message: {
		async get(ctx, i, client) {
			const m = await client.getMessage(str(ctx, 'messageId', i));
			const o = obj(ctx, 'options', i);
			return asData(
				ctx.getNodeParameter('simplify', i, true)
					? simplifyMessage(m, extractOpts(o))
					: withExtracted(m, extractOpts(o)),
			);
		},
		async getAll(ctx, i, client) {
			const f = obj(ctx, 'filters', i);
			const items = await client.listMessages(inbox(ctx, i), {
				limit: limitOf(ctx, i),
				receivedAfter: (f.receivedAfter as string) || undefined,
				dir: f.dir as 'Received' | 'Sent',
			});
			return (ctx.getNodeParameter('simplify', i, true) ? items.map(simplifySummary) : items).map(
				asData,
			);
		},
		async search(ctx, i, client) {
			const f = obj(ctx, 'filters', i);
			const criteria = obj(ctx, 'criteria', i) as SearchCriteria;
			const items = await client.searchMessages(inbox(ctx, i), criteria, {
				limit: limitOf(ctx, i),
				receivedAfter: (f.receivedAfter as string) || undefined,
				dir: f.dir as 'Received' | 'Sent',
			});
			return (ctx.getNodeParameter('simplify', i, true) ? items.map(simplifySummary) : items).map(
				asData,
			);
		},
		async waitFor(ctx, i, client) {
			const o = obj(ctx, 'options', i);
			const lookback = o.lookbackMinutes === undefined ? 60 : Number(o.lookbackMinutes);
			const receivedAfter = o.receivedAfter
				? new Date(String(o.receivedAfter)).toISOString()
				: new Date(Date.now() - lookback * 60000).toISOString();
			const criteria = obj(ctx, 'criteria', i) as SearchCriteria;
			const outcome = await waitForMessage(client, inbox(ctx, i), criteria, {
				timeoutMs: (ctx.getNodeParameter('timeout', i, 60) as number) * 1000,
				receivedAfter,
				sleep,
			}).then(
				(result) => ({ result, error: undefined }),
				(error: unknown) => ({ result: undefined, error }),
			);
			if (outcome.error instanceof WaitTimeoutError) {
				if (o.errorOnTimeout === false) return { found: false, reason: outcome.error.message };
				throw new NodeOperationError(ctx.getNode(), outcome.error.message, { itemIndex: i });
			}
			if (!outcome.result) throw outcome.error;
			const r = outcome.result;
			const body = ctx.getNodeParameter('simplify', i, true)
				? simplifyMessage(r.message, extractOpts(o))
				: withExtracted(r.message, extractOpts(o));
			return asData({ found: true, ...body, waitedMs: r.waitedMs });
		},
		async create(ctx, i, client) {
			const c = obj(ctx, 'content', i);
			const send = ctx.getNodeParameter('send', i, false) as boolean;
			if (!c.text && !c.html)
				throw new NodeOperationError(ctx.getNode(), 'Add Text or HTML content', { itemIndex: i });
			const m = await client.createMessage(inbox(ctx, i), {
				subject: str(ctx, 'subject', i),
				text: (c.text as string) || undefined,
				html: (c.html as string) || undefined,
				from: (c.from as string) || undefined,
				to: send ? str(ctx, 'to', i) : undefined,
				send,
			});
			return asData(m);
		},
		async forward(ctx, i, client) {
			const c = obj(ctx, 'content', i);
			return asData(
				await client.forwardMessage(str(ctx, 'messageId', i), {
					to: str(ctx, 'forwardTo', i),
					text: (c.text as string) || undefined,
					html: (c.html as string) || undefined,
				}),
			);
		},
		async delete(ctx, i, client) {
			await client.deleteMessage(str(ctx, 'messageId', i));
			return deleted();
		},
		async deleteAll(ctx, i, client) {
			await client.deleteAllMessages(inbox(ctx, i));
			return deleted();
		},
	},
	inbox: {
		async create(ctx, i, client) {
			return asData(await client.createInbox(str(ctx, 'name', i)));
		},
		async get(ctx, i, client) {
			const s = await client.getInbox(inbox(ctx, i));
			return asData({ ...s, emailDomain: s.id + '.mailosaur.net' });
		},
		async getAll(_ctx, _i, client) {
			return (await client.listInboxes()).map((s) =>
				asData({ ...s, emailDomain: s.id + '.mailosaur.net' }),
			);
		},
		async update(ctx, i, client) {
			return asData(await client.updateInbox(inbox(ctx, i), { name: str(ctx, 'name', i) }));
		},
		async delete(ctx, i, client) {
			await client.deleteInbox(inbox(ctx, i));
			return deleted();
		},
	},
	device: {
		async create(ctx, i, client) {
			return asData(await client.createDevice(str(ctx, 'name', i), str(ctx, 'sharedSecret', i)));
		},
		async delete(ctx, i, client) {
			await client.deleteDevice(str(ctx, 'deviceId', i));
			return deleted();
		},
		async getAll(_ctx, _i, client) {
			return (await client.listDevices()).map(asData);
		},
		async getOtp(ctx, i, client) {
			return asData(await client.getDeviceOtp(str(ctx, 'deviceId', i)));
		},
		async otpFromSecret(ctx, i, client) {
			return asData(await client.otpFromSecret(str(ctx, 'sharedSecret', i).replace(/\s+/g, '')));
		},
	},
	usage: {
		async getLimits(_ctx, _i, client) {
			return asData(await client.usageLimits());
		},
		async getTransactions(_ctx, _i, client) {
			return (await client.usageTransactions()).map(asData);
		},
	},
};
