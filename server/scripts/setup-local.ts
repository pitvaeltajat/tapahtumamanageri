/**
 * Prepares DynamoDB Local for development: the table, the admin password and a
 * few sample events. Safe to run again; existing events are left alone.
 *
 *   npm run db:setup
 */
import bcrypt from 'bcrypt';
import { CreateTableCommand, ResourceInUseException } from '@aws-sdk/client-dynamodb';
import { config } from '../src/config.js';
import { client, createEvent, listEvents, setAdminPasswordHash } from '../src/lib/dynamodb.js';

const PASSWORD = 'partio';

// The admin password below is public, so this must never reach a real table.
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(config.dynamoEndpoint ?? '')) {
	console.error('Refusing to run: DYNAMODB_ENDPOINT is not a local database. Copy .env.example to .env first.');
	process.exit(1);
}

try {
	// Same keys and index as scripts/create-table.sh, which creates the AWS one.
	await client.send(
		new CreateTableCommand({
			TableName: config.dynamoTable,
			BillingMode: 'PAY_PER_REQUEST',
			AttributeDefinitions: ['pk', 'sk', 'startsAt'].map((AttributeName) => ({ AttributeName, AttributeType: 'S' })),
			KeySchema: [
				{ AttributeName: 'pk', KeyType: 'HASH' },
				{ AttributeName: 'sk', KeyType: 'RANGE' },
			],
			GlobalSecondaryIndexes: [
				{
					IndexName: 'startsAtIndex',
					KeySchema: [
						{ AttributeName: 'pk', KeyType: 'HASH' },
						{ AttributeName: 'startsAt', KeyType: 'RANGE' },
					],
					Projection: { ProjectionType: 'ALL' },
				},
			],
		}),
	);
} catch (err) {
	if (!(err instanceof ResourceInUseException)) throw err;
}

await setAdminPasswordHash(await bcrypt.hash(PASSWORD, 10));

if ((await listEvents()).length === 0) {
	const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
	const base = { audience: 'Kaikki', organizer: 'Lippukunta', registration: '', additionalInfo: '' };
	await createEvent({
		...base,
		title: 'Koloilta',
		description: 'Esimerkkitapahtuma',
		startsAt: `${day(7)}T18:00`,
		endsAt: `${day(7)}T20:00`,
		allDay: false,
	});
	await createEvent({
		...base,
		title: 'Viikonloppuretki',
		description: 'Esimerkkitapahtuma',
		startsAt: day(21),
		endsAt: day(23),
		allDay: true,
	});
}

console.log(`Valmis. Kirjaudu salasanalla: ${PASSWORD}`);
