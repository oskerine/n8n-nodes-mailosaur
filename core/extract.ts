import { Registry } from './registry';
import type { Message } from './types';

export interface ExtractOptions {
	/** Custom regular expression for codes; the first capture group is used when present */
	codePattern?: string;
	/** Only keep links whose URL contains this text (or matches /regex/) */
	linkFilter?: string;
}

export interface CodeExtractor {
	id: string;
	name: string;
	description: string;
	extract(message: Message, options: ExtractOptions): string[];
}

/** Text of a message for regex-based extraction: text body, else HTML with tags stripped. */
export function plainText(message: Message): string {
	if (message.text?.body) return message.text.body;
	const html = message.html?.body ?? '';
	return html
		.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/&nbsp;/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

export function toRegExp(pattern: string, flags = 'g'): RegExp {
	const m = /^\/(.*)\/([gimsuy]*)$/s.exec(pattern.trim());
	if (m) return new RegExp(m[1], Array.from(new Set((m[2] + flags).split(''))).join(''));
	return new RegExp(pattern, flags);
}

function regexAll(text: string, re: RegExp): string[] {
	const out: string[] = [];
	const g = re.global ? re : new RegExp(re.source, re.flags + 'g');
	let m: RegExpExecArray | null;
	while ((m = g.exec(text)) !== null) {
		out.push(m[1] !== undefined ? m[1] : m[0]);
		if (m[0] === '') g.lastIndex++;
	}
	return out;
}

const unique = (a: string[]) => Array.from(new Set(a.filter((s) => s !== undefined && s !== '')));

export const mailosaurCodes: CodeExtractor = {
	id: 'mailosaur',
	name: 'Detected by Mailosaur',
	description: 'Verification codes Mailosaur detected in the HTML and text body',
	extract: (m) =>
		unique([...(m.html?.codes ?? []), ...(m.text?.codes ?? [])].map((c) => String(c.value ?? ''))),
};

export const customPatternCodes: CodeExtractor = {
	id: 'pattern',
	name: 'Custom Pattern',
	description: 'Matches of the Code Pattern regular expression in the message text',
	extract: (m, o) => (o.codePattern ? unique(regexAll(plainText(m), toRegExp(o.codePattern))) : []),
};

export const digitCodes: CodeExtractor = {
	id: 'digits',
	name: '4-8 Digit Numbers',
	description: 'Standalone numbers with 4 to 8 digits in the message text',
	extract: (m) => unique(regexAll(plainText(m), /(?<![\d-])\d{4,8}(?![\d-])/g)),
};

export const codeExtractorRegistry = new Registry<CodeExtractor>('code extractor').registerAll([
	mailosaurCodes,
	customPatternCodes,
	digitCodes,
]);

export interface Extracted {
	code: string | null;
	codes: string[];
	link: string | null;
	links: string[];
}

/**
 * Codes: a custom pattern wins when set; otherwise Mailosaur's detected codes; otherwise 4-8 digit numbers.
 * Links: HTML links first, then text links, de-duplicated, optionally filtered.
 */
export function extract(message: Message, options: ExtractOptions = {}): Extracted {
	const order = options.codePattern ? ['pattern'] : ['mailosaur', 'digits'];
	let codes: string[] = [];
	for (const id of order) {
		codes = codeExtractorRegistry.get(id).extract(message, options);
		if (codes.length) break;
	}
	let links = unique(
		[...(message.html?.links ?? []), ...(message.text?.links ?? [])].map((l) =>
			String(l.href ?? ''),
		),
	);
	if (options.linkFilter) {
		const f = options.linkFilter.trim();
		const isRegex = /^\/.*\/[gimsuy]*$/s.test(f);
		links = links.filter((l) => (isRegex ? toRegExp(f, '').test(l) : l.includes(f)));
	}
	return { code: codes[0] ?? null, codes, link: links[0] ?? null, links };
}
