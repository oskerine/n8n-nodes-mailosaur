/** Minimal Mailosaur API models used by the node (subset of https://mailosaur.com/docs/api). */
export interface MessageAddress {
	name?: string;
	email?: string;
	phone?: string;
}

export interface MessageContent {
	body?: string;
	links?: Array<{ href?: string; text?: string }>;
	codes?: Array<{ value?: string }>;
	images?: Array<{ src?: string; alt?: string }>;
}

export interface Message {
	id: string;
	type?: 'Email' | 'SMS' | string;
	received?: string;
	subject?: string;
	from?: MessageAddress[];
	to?: MessageAddress[];
	cc?: MessageAddress[];
	bcc?: MessageAddress[];
	html?: MessageContent;
	text?: MessageContent;
	attachments?: unknown[];
	metadata?: unknown;
	server?: string;
	[key: string]: unknown;
}

export interface MessageSummary {
	id: string;
	type?: string;
	received?: string;
	subject?: string;
	from?: MessageAddress[];
	to?: MessageAddress[];
	server?: string;
	[key: string]: unknown;
}

export interface SearchCriteria {
	sentFrom?: string;
	sentTo?: string;
	subject?: string;
	body?: string;
	match?: 'ALL' | 'ANY';
}

export interface Inbox {
	id: string;
	name?: string;
	[key: string]: unknown;
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface TransportRequest {
	method: HttpMethod;
	/** Path starting with /api/... */
	path: string;
	qs?: Record<string, string | number | boolean | undefined>;
	body?: unknown;
}

export interface TransportResponse<T = unknown> {
	statusCode: number;
	headers: Record<string, string | string[] | undefined>;
	body: T;
}

/** Injected HTTP layer (n8n's authenticated request helper in the node, a fake in tests). */
export type Transport = <T = unknown>(req: TransportRequest) => Promise<TransportResponse<T>>;
