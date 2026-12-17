import type { INodeProperties } from 'n8n-workflow';
import { inboxLocator } from './common';

export const inboxOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['inbox'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			action: 'Create an inbox',
			description: 'Create a new inbox',
		},
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete an inbox',
			description: 'Permanently delete an inbox and its messages',
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get an inbox',
			description: 'Get an inbox and its email domain',
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many inboxes',
			description: 'List many inboxes in the account',
		},
		{ name: 'Update', value: 'update', action: 'Update an inbox', description: 'Rename an inbox' },
	],
	default: 'getAll',
};

export const inboxFields: INodeProperties[] = [
	inboxLocator('inbox', ['delete', 'get', 'update']),
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Signup tests',
		displayOptions: { show: { resource: ['inbox'], operation: ['create', 'update'] } },
	},
];
