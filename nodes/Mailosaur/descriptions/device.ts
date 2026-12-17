import type { INodeProperties } from 'n8n-workflow';

export const deviceOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['device'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			action: 'Create a device',
			description: 'Add a virtual authenticator device from a shared secret',
		},
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete a device',
			description: 'Delete a virtual authenticator device',
		},
		{
			name: 'Generate One-Time Password',
			value: 'otpFromSecret',
			action: 'Generate one time password from secret',
			description: 'Get the current TOTP code for a shared secret without saving a device',
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many devices',
			description: 'List virtual authenticator devices',
		},
		{
			name: 'Get One-Time Password',
			value: 'getOtp',
			action: 'Get one time password of a device',
			description: 'Get the current TOTP code of a saved device',
		},
	],
	default: 'getOtp',
};

export const deviceFields: INodeProperties[] = [
	{
		displayName: 'Device ID',
		name: 'deviceId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: { show: { resource: ['device'], operation: ['delete', 'getOtp'] } },
	},
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Test user 2FA',
		displayOptions: { show: { resource: ['device'], operation: ['create'] } },
	},
	{
		displayName: 'Shared Secret',
		name: 'sharedSecret',
		type: 'string',
		typeOptions: { password: true },
		required: true,
		default: '',
		description: 'Base32 secret from the 2FA setup (the text behind the QR code) of a test account',
		displayOptions: { show: { resource: ['device'], operation: ['create', 'otpFromSecret'] } },
	},
];
