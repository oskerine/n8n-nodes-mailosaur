import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';
import { handlers } from './actions';
import { deviceFields, deviceOperations } from './descriptions/device';
import { inboxFields, inboxOperations } from './descriptions/inbox';
import { messageFields, messageOperations } from './descriptions/message';
import { usageOperations } from './descriptions/usage';
import { searchInboxes } from './listSearch/searchInboxes';
import { createClient } from './shared/transport';

export class Mailosaur implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Mailosaur',
		name: 'mailosaur',
		icon: { light: 'file:../../icons/mailosaur.svg', dark: 'file:../../icons/mailosaur.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Test email and SMS with Mailosaur: wait for messages, extract verification codes and links, manage inboxes',
		defaults: {
			name: 'Mailosaur',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'mailosaurApi', required: true }],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Device',
						value: 'device',
						description: 'Virtual authenticator devices for 2FA codes',
					},
					{
						name: 'Inbox',
						value: 'inbox',
						description: 'Inboxes (servers) that receive test email and SMS',
					},
					{ name: 'Message', value: 'message', description: 'Email and SMS messages' },
					{ name: 'Usage', value: 'usage', description: 'Account limits and usage' },
				],
				default: 'message',
			},
			messageOperations,
			inboxOperations,
			deviceOperations,
			usageOperations,
			...messageFields,
			...inboxFields,
			...deviceFields,
		],
	};

	methods = {
		listSearch: { searchInboxes },
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const out: INodeExecutionData[] = [];
		const client = createClient(this);
		for (let i = 0; i < items.length; i++) {
			const resource = this.getNodeParameter('resource', i) as string;
			const operation = this.getNodeParameter('operation', i) as string;
			try {
				const handler = handlers[resource]?.[operation];
				if (!handler)
					throw new NodeOperationError(
						this.getNode(),
						'Unsupported operation "' + operation + '" for resource "' + resource + '"',
						{ itemIndex: i },
					);
				const result = await handler(this, i, client);
				const list: IDataObject[] = Array.isArray(result) ? result : [result];
				for (const json of list) out.push({ json, pairedItem: { item: i } });
			} catch (error) {
				if (this.continueOnFail()) {
					out.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				if (error instanceof NodeOperationError)
					throw new NodeOperationError(this.getNode(), error, { itemIndex: i });
				const status = (error as { httpCode?: string; statusCode?: number }).httpCode;
				throw new NodeApiError(this.getNode(), error as JsonObject, {
					itemIndex: i,
					message:
						status === '401'
							? 'Mailosaur rejected the API key (401). Check the credential.'
							: undefined,
				});
			}
		}
		return [out];
	}
}
