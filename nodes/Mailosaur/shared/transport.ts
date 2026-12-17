import type { IExecuteFunctions, IHttpRequestMethods, ILoadOptionsFunctions } from 'n8n-workflow';
import { MailosaurClient } from '../../../core/client';
import type { Transport, TransportResponse } from '../../../core/types';

export const BASE_URL = 'https://mailosaur.com';

/** Bridge the framework-independent client to n8n's authenticated HTTP helper. */
export function createClient(ctx: IExecuteFunctions | ILoadOptionsFunctions): MailosaurClient {
	const transport: Transport = async <T>(
		req: Parameters<Transport>[0],
	): Promise<TransportResponse<T>> => {
		const qs: Record<string, string | number | boolean> = {};
		for (const [k, v] of Object.entries(req.qs ?? {})) if (v !== undefined && v !== '') qs[k] = v;
		const res = await ctx.helpers.httpRequestWithAuthentication.call(ctx, 'mailosaurApi', {
			method: req.method as IHttpRequestMethods,
			url: BASE_URL + req.path,
			qs,
			body: req.body as object | undefined,
			json: true,
			returnFullResponse: true,
		});
		return { statusCode: res.statusCode, headers: res.headers ?? {}, body: res.body as T };
	};
	return new MailosaurClient(transport);
}
