import type { ILoadOptionsFunctions, INodeListSearchResult } from 'n8n-workflow';
import { createClient } from '../shared/transport';

export async function searchInboxes(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const inboxes = await createClient(this).listInboxes();
	const f = (filter ?? '').toLowerCase();
	return {
		results: inboxes
			.filter(
				(s) =>
					!f ||
					String(s.name ?? '')
						.toLowerCase()
						.includes(f) ||
					s.id.toLowerCase().includes(f),
			)
			.map((s) => ({
				name: (s.name ? s.name + ' ' : '') + '(' + s.id + ')',
				value: s.id,
				url: 'https://mailosaur.com/app/servers/' + s.id,
			})),
	};
}
