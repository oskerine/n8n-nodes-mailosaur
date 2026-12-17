import type { INodeProperties } from 'n8n-workflow';
import { inboxLocator, returnAllAndLimit } from './common';

const show = (operation: string[]) => ({ show: { resource: ['message'], operation } });

const criteria: INodeProperties = {
	displayName: 'Search Criteria',
	name: 'criteria',
	type: 'collection',
	placeholder: 'Add Criterion',
	default: {},
	displayOptions: show(['search', 'waitFor']),
	options: [
		{
			displayName: 'Body Contains',
			name: 'body',
			type: 'string',
			default: '',
			description:
				'Text to find in the message body. Mailosaur searches the HTML body only, so a message with no HTML part is not found by this criterion; search by subject or recipient instead.',
		},
		{
			displayName: 'Match',
			name: 'match',
			type: 'options',
			options: [
				{ name: 'All Criteria', value: 'ALL' },
				{ name: 'Any Criterion', value: 'ANY' },
			],
			default: 'ALL',
		},
		{
			displayName: 'Sent From',
			name: 'sentFrom',
			type: 'string',
			default: '',
			placeholder: 'e.g. noreply@example.com',
			description: 'Full email address or phone number the message was sent from',
		},
		{
			displayName: 'Sent To',
			name: 'sentTo',
			type: 'string',
			default: '',
			placeholder: 'e.g. signup-test@abcd1234.mailosaur.net',
			description: 'Full email address or phone number the message was sent to',
		},
		{
			displayName: 'Subject Contains',
			name: 'subject',
			type: 'string',
			default: '',
		},
	],
};

const extractOptions: INodeProperties[] = [
	{
		displayName: 'Code Pattern',
		name: 'codePattern',
		type: 'string',
		default: '',
		placeholder: 'e.g. code: (\\w{6})',
		description:
			'Regular expression for the verification code. The first capture group is used. Leave empty to use the codes Mailosaur detects, then 4-8 digit numbers.',
	},
	{
		displayName: 'Link Filter',
		name: 'linkFilter',
		type: 'string',
		default: '',
		placeholder: 'e.g. /verify',
		description: 'Keep only links that contain this text, or match it when written as /regex/',
	},
];

export const messageOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['message'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			action: 'Create a message',
			description: 'Create a test message in an inbox, optionally sending it to a verified address',
		},
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete a message',
			description: 'Permanently delete a message',
		},
		{
			name: 'Delete All',
			value: 'deleteAll',
			action: 'Delete all messages in an inbox',
			description: 'Permanently delete every message in an inbox',
		},
		{
			name: 'Forward',
			value: 'forward',
			action: 'Forward a message',
			description: 'Forward a message to a verified external address',
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get a message',
			description: 'Get a full message with detected codes and links',
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many messages',
			description: 'List message summaries in an inbox',
		},
		{
			name: 'Search',
			value: 'search',
			action: 'Search messages',
			description: 'Find messages by sender, recipient, subject or body',
		},
		{
			name: 'Wait For',
			value: 'waitFor',
			action: 'Wait for a message',
			description:
				'Wait until a matching email or SMS arrives and return it with its code and links',
		},
	],
	default: 'waitFor',
};

export const messageFields: INodeProperties[] = [
	inboxLocator('message', ['create', 'deleteAll', 'getAll', 'search', 'waitFor']),
	{
		displayName: 'Message ID',
		name: 'messageId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 77061c9f-da47-4009-9f33-9715a3bbf00c',
		displayOptions: show(['delete', 'forward', 'get']),
	},
	criteria,
	{
		displayName: 'Timeout (Seconds)',
		name: 'timeout',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 3600 },
		required: true,
		default: 60,
		description: 'How long to wait for a matching message before failing',
		displayOptions: show(['waitFor']),
	},
	...returnAllAndLimit('message', ['getAll', 'search']),
	{
		displayName: 'Subject',
		name: 'subject',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show(['create']),
	},
	{
		displayName: 'Send To Verified Address',
		name: 'send',
		type: 'boolean',
		default: false,
		description:
			'Whether to also send the email to a verified external address. When off, the message is only created in the inbox (handy for testing).',
		displayOptions: show(['create']),
	},
	{
		displayName: 'To',
		name: 'to',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. nathan@example.com',
		description: 'Must be a verified external email address in your Mailosaur account',
		displayOptions: { show: { resource: ['message'], operation: ['create'], send: [true] } },
	},
	{
		displayName: 'Forward To',
		name: 'forwardTo',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. nathan@example.com',
		description: 'Must be a verified external email address in your Mailosaur account',
		displayOptions: show(['forward']),
	},
	{
		displayName: 'Simplify',
		name: 'simplify',
		type: 'boolean',
		default: true,
		description: 'Whether to return a simplified version of the response instead of the raw data',
		displayOptions: show(['get', 'getAll', 'search', 'waitFor']),
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: show(['get', 'waitFor']),
		options: [
			...extractOptions,
			{
				displayName: 'Error on Timeout',
				name: 'errorOnTimeout',
				type: 'boolean',
				default: true,
				description:
					'Whether to fail when no message arrives in time. When off, outputs an item with found = false.',
				displayOptions: { show: { '/operation': ['waitFor'] } },
			},
			{
				displayName: 'Look Back (Minutes)',
				name: 'lookbackMinutes',
				type: 'number',
				typeOptions: { minValue: 0 },
				default: 60,
				description:
					'Only consider messages received in the last N minutes. Ignored when Received After is set.',
				displayOptions: { show: { '/operation': ['waitFor'] } },
			},
			{
				displayName: 'Received After',
				name: 'receivedAfter',
				type: 'dateTime',
				default: '',
				description:
					'Only consider messages received after this moment, e.g. the time your test triggered the email',
				displayOptions: { show: { '/operation': ['waitFor'] } },
			},
		],
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: show(['getAll', 'search']),
		options: [
			{
				displayName: 'Direction',
				name: 'dir',
				type: 'options',
				options: [
					{ name: 'Received', value: 'Received' },
					{ name: 'Sent', value: 'Sent' },
				],
				default: 'Received',
			},
			{
				displayName: 'Received After',
				name: 'receivedAfter',
				type: 'dateTime',
				default: '',
			},
		],
	},
	{
		displayName: 'Content',
		name: 'content',
		type: 'collection',
		placeholder: 'Add Content',
		default: {},
		displayOptions: show(['create', 'forward']),
		options: [
			{
				displayName: 'From',
				name: 'from',
				type: 'string',
				default: '',
				placeholder: 'e.g. tests@abcd1234.mailosaur.net',
				description: 'Optional sender address; must end with your inbox domain',
				displayOptions: { show: { '/operation': ['create'] } },
			},
			{
				displayName: 'HTML',
				name: 'html',
				type: 'string',
				typeOptions: { rows: 4 },
				default: '',
			},
			{
				displayName: 'Text',
				name: 'text',
				type: 'string',
				typeOptions: { rows: 4 },
				default: '',
			},
		],
	},
];
