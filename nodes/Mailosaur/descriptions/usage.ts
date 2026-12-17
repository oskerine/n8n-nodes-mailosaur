import type { INodeProperties } from 'n8n-workflow';

export const usageOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['usage'] } },
	options: [
		{
			name: 'Get Limits',
			value: 'getLimits',
			action: 'Get usage limits',
			description: 'Get account limits and current usage',
		},
		{
			name: 'Get Transactions',
			value: 'getTransactions',
			action: 'Get usage transactions',
			description: 'Get usage totals for recent days',
		},
	],
	default: 'getLimits',
};
