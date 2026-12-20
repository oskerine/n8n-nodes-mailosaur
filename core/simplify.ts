import { extract, plainText, type ExtractOptions } from './extract';
import type { Message, MessageAddress, MessageSummary } from './types';

const addr = (a?: MessageAddress) => (a ? a.email || a.phone || a.name || '' : '');

/** At most 10 fields, most useful first (n8n UX guideline for Simplify). */
export function simplifyMessage(m: Message, options: ExtractOptions = {}) {
	const x = extract(m, options);
	return {
		id: m.id,
		type: m.type,
		received: m.received,
		subject: m.subject,
		from: addr(m.from?.[0]),
		to: (m.to ?? []).map(addr),
		code: x.code,
		link: x.link,
		links: x.links,
		text: plainText(m),
	};
}

export function simplifySummary(m: MessageSummary) {
	return {
		id: m.id,
		type: m.type,
		received: m.received,
		subject: m.subject,
		from: addr(m.from?.[0]),
		to: (m.to ?? []).map(addr),
		server: m.server,
	};
}

export function withExtracted(m: Message, options: ExtractOptions = {}) {
	return { ...m, extracted: extract(m, options) };
}
