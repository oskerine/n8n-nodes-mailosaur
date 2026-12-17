import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class MailosaurApi implements ICredentialType {
	name = 'mailosaurApi';

	displayName = 'Mailosaur API';

	icon: Icon = { light: 'file:../icons/mailosaur.svg', dark: 'file:../icons/mailosaur.dark.svg' };

	documentationUrl = 'https://github.com/oskerine/n8n-nodes-mailosaur#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Create one in the Mailosaur Dashboard under API keys (an account key or an inbox-scoped key)',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			auth: {
				username: '={{$credentials.apiKey}}',
				password: '',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://mailosaur.com',
			url: '/api/servers',
			method: 'GET',
		},
	};
}
